import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-user-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function isJwtLike(token: string) {
  if (!token || token.startsWith("sb_publishable_")) return false;
  const parts = token.split(".");
  return parts.length === 3 && parts.every((p) => p.length > 0);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function snapBaseUrl() {
  const isProduction = String(Deno.env.get("MIDTRANS_IS_PRODUCTION") || "").toLowerCase() === "true";
  return isProduction
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
}

function uniqueMidtransOrderId(orderNumber: string) {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${orderNumber}-${suffix}`;
}

function sanitizeName(raw: unknown) {
  return String(raw || "").replace(/\s+/g, " ").trim().slice(0, 50);
}

// Midtrans rejects malformed phone numbers, so only send a clean Indonesian
// number when it is clearly valid. Otherwise omit it entirely (it is optional).
function sanitizePhone(raw: unknown) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) digits = `62${digits}`;
  if (digits.length < 8 || digits.length > 15) return "";
  return digits;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const serverKey = (Deno.env.get("MIDTRANS_SERVER_KEY") || "").trim();
    if (!serverKey) {
      return json({ error: "Konfigurasi Midtrans server belum lengkap (MIDTRANS_SERVER_KEY kosong)." }, 500);
    }

    const supabaseUrl = (Deno.env.get("SUPABASE_URL") || "").trim();
    const serviceKey = (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "").trim();
    if (!supabaseUrl || !serviceKey) {
      return json(
        {
          error: "Konfigurasi server auth belum lengkap.",
          reason: !supabaseUrl ? "missing_SUPABASE_URL" : "missing_SUPABASE_SERVICE_ROLE_KEY",
        },
        500,
      );
    }
    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    let body: { order_id?: string; access_token?: string; user_id?: string } = {};
    try {
      body = await req.json();
    } catch {
      return json({ error: "Body request tidak valid." }, 400);
    }

    const authHeader = req.headers.get("Authorization") || "";
    const headerToken = authHeader.replace(/^Bearer\s+/i, "").trim();
    const xUserToken = (req.headers.get("x-user-token") || "").trim();
    const bodyToken = String(body.access_token || "").trim();

    // Prioritas: body.access_token -> x-user-token -> Authorization.
    // Abaikan token publishable (sb_publishable_...) atau yang bukan format JWT (3 segmen).
    const rawCandidates = [bodyToken, xUserToken, headerToken];
    const candidates = rawCandidates.filter((t) => isJwtLike(t));
    const uniqueCandidates = [...new Set(candidates)];

    if (uniqueCandidates.length === 0) {
      return json(
        {
          error: "Unauthorized: token sesi tidak ditemukan/invalid. Silakan login ulang.",
          reason: "missing_token",
          detail: {
            has_body_token: Boolean(bodyToken),
            has_x_user_token: Boolean(xUserToken),
            has_auth_header: Boolean(headerToken),
            body_is_jwt: isJwtLike(bodyToken),
            x_user_is_jwt: isJwtLike(xUserToken),
            auth_is_jwt: isJwtLike(headerToken),
            auth_is_publishable: headerToken.startsWith("sb_publishable_"),
          },
        },
        401,
      );
    }

    // Verify the logged-in user against Supabase Auth (source of truth).
    let callerId = "";
    const verifyErrors: string[] = [];
    for (const token of uniqueCandidates) {
      const { data: callerAuth, error: callerErr } = await admin.auth.getUser(token);
      if (!callerErr && callerAuth?.user?.id) {
        callerId = callerAuth.user.id;
        break;
      }
      verifyErrors.push(callerErr?.message || "unknown_getUser_error");
    }

    if (!callerId) {
      return json(
        {
          error: `Unauthorized: ${verifyErrors[0] || "sesi tidak valid atau sudah berakhir. Silakan login ulang."}`,
          reason: `getUser_failed: ${verifyErrors.join(" | ") || "no_user"}`,
        },
        401,
      );
    }

    const { data: callerProfile, error: callerProfileErr } = await admin
      .from("profiles")
      .select("id, role, is_active")
      .eq("id", callerId)
      .maybeSingle();
    if (callerProfileErr) {
      return json({ error: "Gagal memuat profil pengguna.", reason: `profile_lookup_failed: ${callerProfileErr.message}` }, 500);
    }
    if (!callerProfile) {
      return json({ error: "Unauthorized: profil pengguna tidak ditemukan.", reason: "profile_not_found", caller_id: callerId }, 403);
    }
    if (callerProfile.is_active === false) {
      return json({ error: "Akun tidak aktif.", reason: "profile_inactive" }, 403);
    }
    const isAdmin = callerProfile.role === "admin";

    const orderId = String(body.order_id || "").trim();
    if (!UUID_RE.test(orderId)) return json({ error: "order_id tidak valid." }, 400);

    // Never trust the client for the nominal: always load it from the database.
    const { data: order, error: orderErr } = await admin
      .from("orders")
      .select("id, order_number, user_id, status, payment_status, total")
      .eq("id", orderId)
      .maybeSingle();
    if (orderErr) return json({ error: orderErr.message, reason: "order_lookup_failed" }, 400);
    if (!order) return json({ error: "Pesanan tidak ditemukan.", reason: "order_not_found" }, 404);
    if (order.user_id !== callerId && !isAdmin) {
      return json(
        {
          error: "Akses ditolak. Pesanan ini bukan milik Anda.",
          reason: "order_owner_mismatch",
          detail: { order_user_id: order.user_id, caller_id: callerId, is_admin: isAdmin },
        },
        403,
      );
    }

    if (order.payment_status === "paid") {
      return json({ error: "Pesanan ini sudah dibayar." }, 400);
    }
    if (order.status === "cancelled") {
      return json({ error: "Pesanan sudah dibatalkan." }, 400);
    }
    if (!["awaiting_payment", "awaiting_verification"].includes(order.status)) {
      return json({ error: "Status pesanan tidak dapat dibayar melalui Midtrans." }, 400);
    }

    const grossAmount = Math.round(Number(order.total) || 0);
    if (!Number.isFinite(grossAmount) || grossAmount < 1) {
      return json({ error: "Nominal pesanan tidak valid." }, 400);
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("username, full_name, phone")
      .eq("id", order.user_id)
      .maybeSingle();

    const customerDetails: Record<string, string> = {};
    const displayName = sanitizeName(profile?.full_name || profile?.username);
    if (displayName) customerDetails.first_name = displayName;
    const phone = sanitizePhone(profile?.phone);
    if (phone) customerDetails.phone = phone;
    // Email is intentionally omitted: auth emails are internal
    // (e.g. *.users.hbstore.internal) and invalid external notification targets.

    // Only send transaction_details + customer_details + custom_field1.
    // We intentionally omit item_details so the breakdown can never mismatch
    // gross_amount because of shipping fees or discount rounding.
    let snapData: {
      token?: string;
      redirect_url?: string;
      error_messages?: string[];
      status_message?: string;
      status_code?: string;
    } | null = null;
    let midtransOrderId = "";
    let lastStatus = 500;
    let lastRaw = "";

    for (let attempt = 0; attempt < 3; attempt++) {
      midtransOrderId = uniqueMidtransOrderId(order.order_number);
      const payload: Record<string, unknown> = {
        transaction_details: { order_id: midtransOrderId, gross_amount: grossAmount },
        custom_field1: order.id,
      };
      if (Object.keys(customerDetails).length) {
        payload.customer_details = customerDetails;
      }

      const res = await fetch(snapBaseUrl(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Basic ${btoa(`${serverKey}:`)}`,
        },
        body: JSON.stringify(payload),
      });

      lastStatus = res.status;
      const raw = await res.text();
      lastRaw = raw;
      let parsed: typeof snapData = null;
      try {
        parsed = raw ? JSON.parse(raw) : null;
      } catch {
        parsed = null;
      }

      if (res.ok && parsed?.token) {
        snapData = parsed;
        break;
      }

      snapData = parsed;
      const message = JSON.stringify(parsed || raw || "").toLowerCase();
      const isDuplicate =
        message.includes("order_id") &&
        (message.includes("already") || message.includes("taken") || message.includes("duplicate"));
      if (!isDuplicate) break;
    }

    if (!snapData?.token) {
      const messages = [snapData?.status_message, ...(snapData?.error_messages || [])].filter(
        (item): item is string => Boolean(item && String(item).trim()),
      );
      const detail = messages.join(" | ") || lastRaw.trim() || "Gagal membuat transaksi Midtrans.";
      return json(
        {
          error: detail,
          status: lastStatus,
          status_code: snapData?.status_code || String(lastStatus),
          midtrans: snapData
            ? {
                status_code: snapData.status_code,
                status_message: snapData.status_message,
                error_messages: snapData.error_messages,
              }
            : null,
        },
        502,
      );
    }

    // Track the payment method without altering the existing schema.
    const nowIso = new Date().toISOString();
    let paymentWarning: string | null = null;
    const { data: existingPayment } = await admin
      .from("payments")
      .select("id, status")
      .eq("order_id", order.id)
      .maybeSingle();

    if (existingPayment) {
      const nextStatus = ["rejected", "cancelled"].includes(existingPayment.status)
        ? "unpaid"
        : existingPayment.status;
      const { error: payErr } = await admin
        .from("payments")
        .update({
          method: "midtrans_snap",
          amount: grossAmount,
          status: nextStatus,
          rejection_reason: null,
          updated_at: nowIso,
        })
        .eq("id", existingPayment.id);
      if (payErr) {
        console.error("midtrans-create-transaction: update payments failed", {
          message: payErr.message,
          code: payErr.code,
          details: payErr.details,
        });
        paymentWarning = payErr.message;
      }
    } else {
      const { error: payErr } = await admin.from("payments").insert({
        order_id: order.id,
        method: "midtrans_snap",
        amount: grossAmount,
        status: "unpaid",
      });
      if (payErr) {
        console.error("midtrans-create-transaction: insert payments failed", {
          message: payErr.message,
          code: payErr.code,
          details: payErr.details,
        });
        paymentWarning = payErr.message;
      }
    }

    return json({
      token: snapData.token,
      redirect_url: snapData.redirect_url || null,
      midtrans_order_id: midtransOrderId,
      ...(paymentWarning ? { warning: paymentWarning } : {}),
    });
  } catch (e) {
    console.error("midtrans-create-transaction: unhandled error", {
      message: (e as Error)?.message,
      stack: (e as Error)?.stack,
    });
    return json({ error: (e as Error)?.message || "Server error" }, 500);
  }
});
