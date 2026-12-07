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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) return json({ error: "Unauthorized" }, 401);

    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(url, serviceKey);

    const { data: callerAuth, error: callerErr } = await admin.auth.getUser(token);
    if (callerErr || !callerAuth?.user) return json({ error: "Session tidak valid." }, 401);

    const { data: callerProfile } = await admin
      .from("profiles")
      .select("id, role, is_active")
      .eq("id", callerAuth.user.id)
      .maybeSingle();

    if (!callerProfile || callerProfile.role !== "admin" || callerProfile.is_active === false) {
      return json({ error: "Akses ditolak. Hanya admin aktif yang diizinkan." }, 403);
    }

    const { action, user_id, new_password, is_active, role } = await req.json();
    if (!user_id) return json({ error: "user_id wajib diisi." }, 400);

    const { data: targetProfile } = await admin.from("profiles").select("*").eq("id", user_id).maybeSingle();
    if (!targetProfile) return json({ error: "Pengguna tidak ditemukan." }, 404);

    if (action === "reset_password") {
      const pw = String(new_password || "");
      if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) {
        return json({ error: "Password baru minimal 8 karakter dengan huruf dan angka." }, 400);
      }
      const { error: upErr } = await admin.auth.admin.updateUserById(user_id, { password: pw });
      if (upErr) return json({ error: upErr.message || "Gagal mereset password." }, 400);

      await admin.from("auth_rate_limits").delete().eq("key", `login_user:${targetProfile.username}`);
      await admin.from("admin_audit_logs").insert({
        admin_id: callerProfile.id,
        action: "admin_reset_password",
        target_table: "profiles",
        target_id: user_id,
        metadata: { username: targetProfile.username },
      });
      return json({ ok: true, message: "Password pengguna berhasil direset." });
    }

    if (action === "toggle_active") {
      if (user_id === callerProfile.id) {
        return json({ error: "Admin tidak dapat menonaktifkan akun sendiri." }, 400);
      }
      const nextActive = Boolean(is_active);
      const { error: actErr } = await admin
        .from("profiles")
        .update({ is_active: nextActive, updated_at: new Date().toISOString() })
        .eq("id", user_id);
      if (actErr) return json({ error: actErr.message }, 400);

      await admin.from("admin_audit_logs").insert({
        admin_id: callerProfile.id,
        action: "admin_toggle_user_active",
        target_table: "profiles",
        target_id: user_id,
        metadata: { username: targetProfile.username, is_active: nextActive },
      });
      return json({ ok: true, is_active: nextActive });
    }

    if (action === "set_role") {
      if (user_id === callerProfile.id) {
        return json({ error: "Admin tidak dapat mengubah role akun sendiri." }, 400);
      }
      if (!["user", "admin"].includes(role)) {
        return json({ error: "Role tidak valid." }, 400);
      }
      const { error: roleErr } = await admin
        .from("profiles")
        .update({ role, updated_at: new Date().toISOString() })
        .eq("id", user_id);
      if (roleErr) return json({ error: roleErr.message }, 400);

      await admin.from("admin_audit_logs").insert({
        admin_id: callerProfile.id,
        action: "admin_set_user_role",
        target_table: "profiles",
        target_id: user_id,
        metadata: { username: targetProfile.username, from_role: targetProfile.role, to_role: role },
      });
      return json({ ok: true, role });
    }

    return json({ error: "Aksi tidak dikenal." }, 400);
  } catch (e) {
    return json({ error: e?.message || "Server error" }, 500);
  }
});
