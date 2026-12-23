# Peak Bikes — Stripe Database Migrations 008

**Document ID:** `PEAK_STRIPE_DATABASE_MIGRATIONS_008`  
**Migration File:** `supabase/migrations/202612210020_stripe_checkout_terminal_pos.sql`  
**Staging Status:** **Applied & Verified Live on `eppddahwzrfeavsyxobz`** (`stripe_terminal_locations` seeded with `Peak Bikes Chesterfield`, `stripe_terminal_readers`, and `orders` 0020 columns verified).

- Extends `public.orders` with `stripe_checkout_session_id` (unique), `channel` (`online` | `pos`), `terminal_reader_id`, and `terminal_location_id`.
- Adds unique partial index `idx_order_refunds_provider_refund_id` on `public.order_refunds`.
- Adds `public.stripe_terminal_locations` (seeded with `Peak Bikes Chesterfield`, `Unit 2 Old Brick Works Lane, Chesterfield, S41 7JD, GB`) and `public.stripe_terminal_readers` with RLS restricted to `admin_has_permission('orders:read')`.
