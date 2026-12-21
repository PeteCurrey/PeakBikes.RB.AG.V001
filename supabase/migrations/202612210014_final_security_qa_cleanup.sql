-- Migration 0014: Final SECURITY DEFINER & Search-Path Audit Cleanup (PROMPT 010)
-- Depends on: 202612210013_complete_search_path_hardening.sql
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

-- 1. Drop superseded redeem_discount_atomic (replaced by reserve_discount_atomic + confirm_discount_redemption)
drop function if exists public.redeem_discount_atomic(uuid, uuid, text, numeric);

-- 2. Harden remaining helper/trigger functions with SET search_path = ''
alter function public.auth_aal() set search_path = '';
alter function public.prevent_audit_log_mutation() set search_path = '';
alter function public.prevent_inventory_movement_mutation() set search_path = '';

-- 3. Confirm RLS helper functions are callable by authenticated (needed for RLS policy evaluation)
--    while all mutating RPCs are strictly restricted to service_role only.
revoke all on function public.admin_requires_mfa(uuid) from public, anon;
grant execute on function public.admin_requires_mfa(uuid) to authenticated, service_role;

revoke all on function public.is_verified_admin() from public, anon;
grant execute on function public.is_verified_admin() to authenticated, service_role;

revoke all on function public.admin_has_permission(text) from public, anon;
grant execute on function public.admin_has_permission(text) to authenticated, service_role;
