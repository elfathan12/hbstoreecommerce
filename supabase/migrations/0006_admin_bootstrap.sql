-- 0006_admin_bootstrap.sql
-- MANUAL ADMIN BOOTSTRAP (run in Supabase SQL Editor after the admin user registers/logs in once)
-- Replace the username below with your admin username.
-- This keeps role escalation out of public registration flow.

-- Example:
-- update public.profiles set role = 'admin', updated_at = now() where username = 'adminhb';

-- To verify:
-- select id, username, role from public.profiles where username = 'adminhb';
