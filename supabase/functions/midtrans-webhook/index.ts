import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface MidtransNotification {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  fraud_status?: string;
  payment_type?: string;
  transaction_id?: string;
  status_message?: string;
  custom_field1?: string;
  custom_field2?: string;
}

async function sha512Hex(value: string) {
  const digest = await crypto.subtle.digest("SHA-512", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function recordHistory(
  admin: ReturnType<typeof createClient>,
  orderId: string,
  fromStatus: string | null,
  toStatus: string,
  note: string,
) {
  await admin.from("order_status_history").insert({
    order_id: orderId,
    from_status: fromStatus,
    to_status: toStatus,
    note,
    changed_by: null,
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    let body: MidtransNotification = {};
    try {
      body = await req.json();
    } catch {
      return json({ error: "Body request tidak valid." }, 400);
    }

    const orderIdRaw = String(body.order_id || "").trim();

    // "Test notification URL" from the Midtrans Dashboard sends a dummy payload.
    // Acknowledge it immediately without touching the database.
    if (orderIdRaw.startsWith("payment_notif_test")) {
      return json({ received: true, test: true });
    }

    const signatureSecret = (Deno.env.get("MIDTRANS_SIGNATURE_KEY") || "").trim();
    const serverKey = (Deno.env.get("MIDTRANS_SERVER_KEY") || "").trim();
    if (!signatureSecret && !serverKey) {
      return json({ error: "Konfigurasi Midtrans server belum lengkap." }, 500);
    }

    const statusCode = String(body.status_code || "");
    const grossAmount = String(body.gross_amount || "");
    const incomingSignature = String(body.signature_key || "");

    if (!orderIdRaw || !statusCode || !grossAmount || !incomingSignature) {
      console.error("Midtrans webhook payload incomplete", {
        order_id: orderIdRaw,
        has_status_code: Boolean(statusCode),
        has_gross_amount: Boolean(grossAmount),
        has_signature_key: Boolean(incomingSignature),
      });
      // Valid JSON but unusable payload: acknowledge without touching the DB.
      return json({ received: true, ignored: true });
    }

    // Midtrans signature: SHA512(order_id + status_code + gross_amount + key).
    // The new Dashboard uses a dedicated Signature Key, while older setups use
    // the Server Key. Accept the payload if it matches either configured key.
    const candidateKeys = [signatureSecret, serverKey].filter((key) => key.length > 0);
    let signatureValid = false;
    for (const key of candidateKeys) {
      const expectedSignature = await sha512Hex(`${orderIdRaw}${statusCode}${grossAmount}${key}`);
      if (expectedSignature === incomingSignature) {
        signatureValid = true;
        break;
      }
    }

    if (!signatureValid) {
      console.error("Midtrans webhook signature mismatch", {
        order_id: orderIdRaw,
        status_code: statusCode,
        gross_amount: grossAmount,
      });
      // Always acknowledge so Midtrans does not treat the endpoint as failing.
      // No database changes are made for unverified payloads.
      return json({ received: true, ignored: true });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Identify the original HBSTORE order. custom_field1 is set to the order UUID
    // when the Snap transaction is created, so it is the most reliable reference.
    let order: Record<string, unknown> | null = null;
    const customId = String(body.custom_field1 || "").trim();
    if (customId && UUID_RE.test(customId)) {
      const { data } = await admin.from("orders").select("*").eq("id", customId).maybeSingle();
      order = data;
    }
    if (!order) {
      // Fallback: midtrans order id is "<order_number>-<timestamp>-<random>"
      const baseOrderNumber = orderIdRaw.replace(/-[0-9]{10,}-[a-z0-9]+$/i, "").replace(/-[0-9]{10,}$/i, "");
      if (baseOrderNumber) {
        const { data } = await admin
          .from("orders")
          .select("*")
          .eq("order_number", baseOrderNumber)
          .maybeSingle();
        order = data;
      }
    }

    if (!order) {
      // Acknowledge so Midtrans stops retrying; nothing else to update.
      return json({ received: true, ignored: true });
    }

    const orderUuid = String(order.id);
    const fromStatus = String(order.status || "");
    const fromPayment = String(order.payment_status || "");
    const nowIso = new Date().toISOString();
    const amountNumber = Number(grossAmount) || 0;
    const paymentType = String(body.payment_type || "").trim();
    const paymentMethod = paymentType ? `midtrans_${paymentType}` : "midtrans_snap";

    const { data: existingPayment } = await admin
      .from("payments")
      .select("id, status, paid_at")
      .eq("order_id", orderUuid)
      .maybeSingle();

    const transactionStatus = String(body.transaction_status || "").toLowerCase();
    const fraudStatus = String(body.fraud_status || "").toLowerCase();

    let outcome: "paid" | "pending" | "deny" | "cancel" | "expire" | "refund" | "other" = "other";
    if (transactionStatus === "settlement") {
      outcome = "paid";
    } else if (transactionStatus === "capture") {
      if (!fraudStatus || fraudStatus === "accept") outcome = "paid";
      else if (fraudStatus === "challenge") outcome = "pending";
      else outcome = "deny";
    } else if (transactionStatus === "pending") {
      outcome = "pending";
    } else if (transactionStatus === "deny") {
      outcome = "deny";
    } else if (transactionStatus === "cancel") {
      outcome = "cancel";
    } else if (transactionStatus === "expire") {
      outcome = "expire";
    } else if (["refund", "partial_refund", "chargeback", "partial_chargeback"].includes(transactionStatus)) {
      outcome = "refund";
    }

    if (outcome === "paid") {
      if (existingPayment) {
        await admin
          .from("payments")
          .update({
            status: "paid",
            method: paymentMethod,
            amount: amountNumber || undefined,
            paid_at: existingPayment.paid_at || nowIso,
            verified_at: nowIso,
            rejection_reason: null,
            updated_at: nowIso,
          })
          .eq("id", existingPayment.id);
      } else {
        await admin.from("payments").insert({
          order_id: orderUuid,
          method: paymentMethod,
          amount: amountNumber,
          status: "paid",
          paid_at: nowIso,
          verified_at: nowIso,
        });
      }

      const keepStatus = ["shipped", "completed"].includes(fromStatus);
      const nextStatus = keepStatus ? fromStatus : "processing";
      if (fromPayment !== "paid" || fromStatus !== nextStatus) {
        await admin
          .from("orders")
          .update({ status: nextStatus, payment_status: "paid", updated_at: nowIso })
          .eq("id", orderUuid);
        await recordHistory(
          admin,
          orderUuid,
          fromStatus,
          nextStatus,
          "Pembayaran Midtrans berhasil (settlement/capture) dan terverifikasi otomatis.",
        );
      } else {
        await admin
          .from("orders")
          .update({ payment_status: "paid", updated_at: nowIso })
          .eq("id", orderUuid);
      }
    } else if (outcome === "pending") {
      if (fromPayment !== "paid") {
        if (existingPayment) {
          await admin
            .from("payments")
            .update({
              status: "unpaid",
              method: paymentMethod,
              amount: amountNumber || undefined,
              updated_at: nowIso,
            })
            .eq("id", existingPayment.id);
        }
        if (fromPayment === "unpaid") {
          await admin
            .from("orders")
            .update({ payment_status: "unpaid", updated_at: nowIso })
            .eq("id", orderUuid);
        }
      }
    } else if (outcome === "deny") {
      if (fromPayment !== "paid") {
        if (existingPayment) {
          await admin
            .from("payments")
            .update({ status: "rejected", method: paymentMethod, updated_at: nowIso })
            .eq("id", existingPayment.id);
        }
        await admin
          .from("orders")
          .update({ payment_status: "rejected", updated_at: nowIso })
          .eq("id", orderUuid);
        if (fromPayment !== "rejected") {
          await recordHistory(
            admin,
            orderUuid,
            fromStatus,
            fromStatus,
            "Pembayaran Midtrans ditolak. Silakan coba metode pembayaran lain.",
          );
        }
      }
    } else if (outcome === "cancel" || outcome === "expire") {
      if (fromPayment !== "paid" && !["shipped", "completed"].includes(fromStatus)) {
        if (existingPayment) {
          await admin
            .from("payments")
            .update({ status: "cancelled", method: paymentMethod, updated_at: nowIso })
            .eq("id", existingPayment.id);
        }
        await admin
          .from("orders")
          .update({
            status: "cancelled",
            payment_status: "cancelled",
            cancel_reason:
              outcome === "expire"
                ? "Pembayaran Midtrans kedaluwarsa."
                : "Pembayaran Midtrans dibatalkan.",
            updated_at: nowIso,
          })
          .eq("id", orderUuid);
        await recordHistory(
          admin,
          orderUuid,
          fromStatus,
          "cancelled",
          outcome === "expire"
            ? "Pesanan dibatalkan otomatis karena pembayaran Midtrans kedaluwarsa."
            : "Pesanan dibatalkan karena pembayaran Midtrans dibatalkan.",
        );
      }
    } else if (outcome === "refund") {
      if (existingPayment) {
        await admin
          .from("payments")
          .update({ status: "refunded", method: paymentMethod, updated_at: nowIso })
          .eq("id", existingPayment.id);
      }
      await admin
        .from("orders")
        .update({ payment_status: "refunded", updated_at: nowIso })
        .eq("id", orderUuid);
      if (fromPayment !== "refunded") {
        await recordHistory(
          admin,
          orderUuid,
          fromStatus,
          fromStatus,
          "Dana pembayaran Midtrans dikembalikan (refund/chargeback).",
        );
      }
    }

    return json({ received: true });
  } catch (e) {
    return json({ error: (e as Error)?.message || "Server error" }, 500);
  }
});
