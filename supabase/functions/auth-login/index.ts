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

async function isRateLimited(admin: ReturnType<typeof createClient>, keys: string[]) {
  const now = new Date();
  for (const key of keys) {
    const { data: row } = await admin.from("auth_rate_limits").select("*").eq("key", key).maybeSingle();
    if (row?.blocked_until && new Date(row.blocked_until) > now) {
      const waitMin = Math.ceil((new Date(row.blocked_until).getTime() - now.getTime()) / 60000);
      return { blocked: true, waitMin };
    }
  }
  return { blocked: false, waitMin: 0 };
}

async function recordFailure(admin: ReturnType<typeof createClient>, keys: string[], maxAttempts = 5, windowMinutes = 15) {
  const now = new Date();
  for (const key of keys) {
    const { data: row } = await admin.from("auth_rate_limits").select("*").eq("key", key).maybeSingle();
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
  }
}

async function clearFailures(admin: ReturnType<typeof createClient>, keys: string[]) {
  await admin.from("auth_rate_limits").delete().in("key", keys);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const { username, password } = await req.json();
    const cleanUsername = String(username || "").trim().toLowerCase();
    const cleanPassword = String(password || "");
    if (!cleanUsername || !cleanPassword) {
      return json({ error: "Username dan password wajib diisi." }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const admin = createClient(url, serviceKey);

    const ip = getClientIp(req);
    const limitKeys = [`login_user:${cleanUsername}`, `login_ip:${ip}`];
    const limitCheck = await isRateLimited(admin, limitKeys);
    if (limitCheck.blocked) {
      return json({ error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${limitCheck.waitMin} menit.` }, 429);
    }

    const { data: identity } = await admin
      .from("auth_identities")
      .select("auth_email, user_id")
      .eq("username", cleanUsername)
      .maybeSingle();

    if (!identity) {
      await recordFailure(admin, limitKeys);
      return json({ error: "Username atau password salah." }, 401);
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("id, role, is_active, username, full_name, phone, avatar_url")
      .eq("id", identity.user_id)
      .maybeSingle();

    if (!profile || profile.is_active === false) {
      return json({ error: "Akun dinonaktifkan. Hubungi admin untuk informasi lebih lanjut." }, 403);
    }

    const pub = createClient(url, anonKey);
    const { data: signIn, error: signErr } = await pub.auth.signInWithPassword({
      email: identity.auth_email,
      password: cleanPassword,
    });

    if (signErr || !signIn.session) {
      await recordFailure(admin, limitKeys);
      return json({ error: "Username atau password salah." }, 401);
    }

    await clearFailures(admin, limitKeys);
    return json({ session: signIn.session, user: signIn.user, profile });
  } catch (e) {
    return json({ error: e?.message || "Server error" }, 500);
  }
});
