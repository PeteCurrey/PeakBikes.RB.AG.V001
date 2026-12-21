-- Migration 0013: Complete SET search_path = '' Hardening for Inventory, Order & Discount RPCs
-- Depends on: 202612210012_security_definer_hardening_integrations.sql
-- Do NOT apply directly without reviewing supabase/migrations/README.md.

alter function public.adjust_inventory_stock(uuid, uuid, text, int, text, uuid, text, text)
  set search_path = '';

alter function public.reserve_variant_stock(uuid, uuid, int, text, uuid, text, text)
  set search_path = '';

alter function public.release_variant_stock(uuid, uuid, int, text, uuid, text, text)
  set search_path = '';

alter function public.cancel_purchase_order(uuid, uuid)
  set search_path = '';

alter function public.reserve_order_stock(uuid, jsonb, uuid, text)
  set search_path = '';

alter function public.release_expired_order_reservations(int)
  set search_path = '';

alter function public.reserve_discount_atomic(uuid, uuid, text, numeric)
  set search_path = '';

-- Re-verify strict service_role EXECUTE grants
revoke all on function public.adjust_inventory_stock(uuid, uuid, text, int, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.adjust_inventory_stock(uuid, uuid, text, int, text, uuid, text, text) to service_role;

revoke all on function public.reserve_variant_stock(uuid, uuid, int, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.reserve_variant_stock(uuid, uuid, int, text, uuid, text, text) to service_role;

revoke all on function public.release_variant_stock(uuid, uuid, int, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.release_variant_stock(uuid, uuid, int, text, uuid, text, text) to service_role;

revoke all on function public.cancel_purchase_order(uuid, uuid) from public, anon, authenticated;
grant execute on function public.cancel_purchase_order(uuid, uuid) to service_role;

revoke all on function public.reserve_order_stock(uuid, jsonb, uuid, text) from public, anon, authenticated;
grant execute on function public.reserve_order_stock(uuid, jsonb, uuid, text) to service_role;

revoke all on function public.release_expired_order_reservations(int) from public, anon, authenticated;
grant execute on function public.release_expired_order_reservations(int) to service_role;

revoke all on function public.reserve_discount_atomic(uuid, uuid, text, numeric) from public, anon, authenticated;
grant execute on function public.reserve_discount_atomic(uuid, uuid, text, numeric) to service_role;
