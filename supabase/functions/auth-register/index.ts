import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64);
  return (req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || "unknown").slice(0, 64);
}

async function checkRateLimit(admin: ReturnType<typeof createClient>, key: string, maxAttempts: number, windowMinutes: number) {
  const now = new Date();
  const { data: row } = await admin.from("auth_rate_limits").select("*").eq("key", key).maybeSingle();
  if (row?.blocked_until && new Date(row.blocked_until) > now) {
    const waitMin = Math.ceil((new Date(row.blocked_until).getTime() - now.getTime()) / 60000);
    return { blocked: true, waitMin };
  }
  const windowStart = row?.window_started_at ? new Date(row.window_started_at) : now;
  const expired = now.getTime() - windowStart.getTime() > windowMinutes * 60 * 1000;
  const nextAttempts = expired ? 1 : (row?.attempts || 0) + 1;
  const blockedUntil = nextAttempts >= maxAttempts ? new Date(now.getTime() + windowMinutes * 60 * 1000).toISOString() : null;

  await admin.from("auth_rate_limits").upsert({
    key,
    attempts: nextAttempts,
    window_started_at: expired ? now.toISOString() : windowStart.toISOString(),
    blocked_until: blockedUntil,
    updated_at: now.toISOString(),
  });
  return { blocked: false, waitMin: 0 };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const { username, password, full_name } = await req.json();
    const cleanUsername = String(username || "").trim().toLowerCase();
    const cleanPassword = String(password || "");
    const cleanName = String(full_name || "").trim();

    if (!/^[a-z0-9._-]{3,30}$/.test(cleanUsername)) {
      return json({ error: "Username harus 3-30 karakter (huruf, angka, titik, underscore, atau strip)." }, 400);
    }
    if (["admin", "administrator", "root", "system"].includes(cleanUsername)) {
      return json({ error: "Username tersebut tidak tersedia." }, 400);
    }
    if (cleanPassword.length < 8 || !/[A-Za-z]/.test(cleanPassword) || !/[0-9]/.test(cleanPassword)) {
      return json({ error: "Password minimal 8 karakter dan harus mengandung huruf serta angka." }, 400);
    }
    if (cleanName.length < 2 || cleanName.length > 80) {
      return json({ error: "Nama lengkap wajib diisi (2-80 karakter)." }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(url, serviceKey);

    const ip = getClientIp(req);
    const rate = await checkRateLimit(admin, `register:${ip}`, 8, 15);
    if (rate.blocked) {
      return json({ error: `Terlalu banyak percobaan pendaftaran. Coba lagi dalam ${rate.waitMin} menit.` }, 429);
    }

    const { data: existing } = await admin.from("auth_identities").select("id").eq("username", cleanUsername).maybeSingle();
    if (existing) return json({ error: "Username sudah digunakan." }, 409);

    // Internal-only email identity for Supabase Auth (never exposed to clients)
    const authEmail = `${cleanUsername}.${crypto.randomUUID().slice(0, 12)}@users.hbstore.internal`;
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: authEmail,
      password: cleanPassword,
      email_confirm: true,
      user_metadata: { username: cleanUsername, full_name: cleanName, role: "user" },
    });
    if (createErr || !created.user) {
      console.error("auth-register: createUser failed", { message: createErr?.message, status: (createErr as any)?.status });
      return json({ error: createErr?.message || "Gagal membuat akun." }, 400);
    }

    const userId = created.user.id;
    const { error: identErr } = await admin
      .from("auth_identities")
      .insert({ username: cleanUsername, user_id: userId, auth_email: authEmail });
    if (identErr) {
      console.error("auth-register: insert auth_identities failed", { message: identErr.message, code: identErr.code, details: identErr.details, hint: identErr.hint });
      await admin.auth.admin.deleteUser(userId);
      return json({ error: `Gagal menyimpan identitas username. (${identErr.message})` }, 400);
    }

    // Public registration always assigns role = 'user'
    const { error: profileErr } = await admin
      .from("profiles")
      .insert({ id: userId, username: cleanUsername, full_name: cleanName, role: "user", is_active: true });
    if (profileErr) {
      console.error("auth-register: insert profiles failed", { message: profileErr.message, code: profileErr.code, details: profileErr.details, hint: profileErr.hint });
      await admin.from("auth_identities").delete().eq("user_id", userId);
      await admin.auth.admin.deleteUser(userId);
      return json({ error: `Gagal membuat profil. (${profileErr.message})` }, 400);
    }

    return json({ ok: true, user: { id: userId, username: cleanUsername } }, 201);
  } catch (e) {
    return json({ error: e?.message || "Server error" }, 500);
  }
});
