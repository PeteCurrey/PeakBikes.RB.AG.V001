# Peak Bikes — Customer Data Model & Proposed Schema Additions (001)

**Document ID:** `PEAK_CUSTOMER_DATA_MODEL_001`  
**Programme:** Peak Bikes Customer Experience Platform — Creative Directive 001  
**Constraint:** Inspection & specification only. **Do not apply migrations to production.**

---

## 1. Existing Customer-Related Schema (Migrations `0001`–`0012`)

| Table | Key Columns & Relationships | Current Gap for Customer Dashboard |
| :--- | :--- | :--- |
| `public.customers` (`0006`, `0007`) | `id (uuid PK)`, `email (unique)`, `first_name`, `last_name`, `phone`, `marketing_opt_in`, `consent_recorded_at`, `consent_source`, `tags`, `notes` | **No `auth_user_id` (`uuid unique FK -> auth.users.id`)**! Customers cannot authenticate or own rows via RLS. |
| `public.orders` (`0005`, `0006`) | `id`, `order_number`, `customer_id (FK -> customers)`, `customer_email`, `shipping_address (jsonb)`, `billing_address (jsonb)`, `status`, `payment_status`, `subtotal_gbp`, `discount_total_gbp`, `shipping_total_gbp`, `vat_total_gbp`, `total_gbp` | No customer RLS policy (`SELECT` restricted to `admin_has_permission('orders:read')`). |
| `public.order_items` (`0005`) | `id`, `order_id`, `product_id`, `variant_id`, `product_name`, `variant_title`, `sku`, `unit_price_gbp`, `unit_cost_gbp`, `qty_ordered`, `qty_fulfilled`, `qty_returned` | **Contains `unit_cost_gbp`** — customer RLS/views must NEVER expose `unit_cost_gbp`. |
| `public.order_fulfilments` (`0005`) | `id`, `order_id`, `carrier`, `tracking_number`, `dispatched_at`, `notes` | Missing `tracking_url` and `estimated_delivery_at` columns. |
| `public.order_returns` & `order_return_items` (`0005`) | `id`, `order_id`, `return_number`, `status ('requested'\|'approved'\|'received'\|'refunded'\|'rejected')`, `reason`, `refund_amount_gbp` | Missing `customer_notes` and `requested_by_customer_id` for customer-initiated return tracking. |
| `public.order_refunds` (`0006`) | `id`, `order_id`, `return_id`, `payment_id`, `amount_gbp`, `reason`, `status ('pending_provider'\|'succeeded'\|'failed')`, `confirmed_at` | Customer RLS needed (excluding internal admin fields if sensitive). |
| `public.support_tickets` (`0006`) | `id`, `ticket_number`, `customer_id`, `order_id`, `subject`, `status`, `priority`, `assigned_to` | **No `support_ticket_messages` table** for two-way customer/staff replies. |
| `public.customer_consents` (`0007`) | `id`, `customer_id`, `purpose`, `channel`, `source`, `status`, `granted_at`, `withdrawn_at` | Customer RLS needed for self-service read & insert. |
| `public.customer_privacy_requests` (`0007`) | `id`, `customer_id`, `request_type ('access_export'\|'erasure')`, `status`, `requested_at`, `completed_at` | Customer RLS needed for self-service read & request creation. |
| `public.product_documents` (`0003`) | `id`, `product_id`, `title`, `doc_type`, `url`, `file_size_bytes` | Publicly readable; covers product manuals/geometry charts. |

---

## 2. Proposed Additive Schema Additions (Future Migration `0013+`)

All additions are strictly **additive** and preserve existing admin/storefront contracts:

### 2.1 Identity Link & Address Book
1. **`public.customers` (alter):**
   - `auth_user_id uuid unique references auth.users(id) on delete set null`
   - `email_verified_at timestamptz`
   - `avatar_url text`
   - `preferred_units text default 'metric' check (preferred_units in ('metric', 'imperial'))`
   - Index: `idx_customers_auth_user_id on public.customers(auth_user_id)`
2. **`public.customer_addresses` (new):**
   - `id uuid PK`, `customer_id uuid FK -> customers(id) on delete cascade`
   - `label text` (e.g., `'Home'`, `'Work'`), `recipient_name text not null`, `phone text`
   - `line1 text not null`, `line2 text`, `city text not null`, `county text`, `postcode text not null`, `country text not null default 'GB'`
   - `is_default_shipping boolean default false`, `is_default_billing boolean default false`
   - `created_at`, `updated_at`

### 2.2 Tracking, Returns & Support Messaging Extensions
3. **`public.order_fulfilments` (alter):**
   - `tracking_url text`, `estimated_delivery_at timestamptz`
4. **`public.order_returns` (alter):**
   - `customer_notes text`, `initiated_by_type text default 'admin' check (initiated_by_type in ('admin', 'customer'))`
5. **`public.support_ticket_messages` (new):**
   - `id uuid PK`, `ticket_id uuid FK -> support_tickets(id) on delete cascade`
   - `sender_type text not null check (sender_type in ('customer', 'staff', 'system'))`
   - `sender_id uuid` (`customers.id` or `admin_users.id`), `body text not null`, `is_internal_note boolean not null default false`
   - `created_at timestamptz default now()`
   - *(Note: RLS must hide `is_internal_note = true` from customers.)*

### 2.3 My Bikes, My Garage, Saved Items & My Builds
6. **`public.customer_bikes` (new):**
   - `id uuid PK`, `customer_id uuid FK -> customers(id) on delete cascade`
   - `product_id uuid nullable FK -> products(id) on delete set null`, `variant_id uuid nullable FK -> product_variants(id) on delete set null`, `order_item_id uuid nullable FK -> order_items(id) on delete set null`
   - `nickname text`, `manufacturer text not null`, `model text not null`, `model_year int`, `frame_size text`, `wheel_size text`, `discipline text` (`road`, `gravel`, `mtb`, `ebike`, `commuter`, `track`)
   - `frame_serial_number text`, `purchase_date date`, `purchase_source text check (purchase_source in ('peak_bikes', 'other_retailer', 'private', 'custom_build'))`
   - `specs_json jsonb not null default '{}'::jsonb` *(structured for AI Pit Crew context)*
   - `image_url text`, `notes text`, `is_primary boolean default false`, `created_at`, `updated_at`
7. **`public.customer_garage_items` (new):**
   - `id uuid PK`, `customer_id uuid FK -> customers(id) on delete cascade`, `bike_id uuid nullable FK -> customer_bikes(id) on delete set null`
   - `product_id uuid nullable FK -> products(id) on delete set null`, `variant_id uuid nullable FK -> product_variants(id) on delete set null`, `order_item_id uuid nullable FK -> order_items(id) on delete set null`
   - `item_type text not null check (item_type in ('component', 'accessory', 'apparel', 'tool', 'consumable'))`
   - `brand text`, `name text not null`, `sku text`, `installed_at date`, `removed_at date`, `status text default 'installed' check (status in ('installed', 'spare', 'retired'))`, `notes text`, `created_at`, `updated_at`
8. **`public.bike_maintenance_logs` (new):**
   - `id uuid PK`, `customer_id uuid FK -> customers(id) on delete cascade`, `bike_id uuid FK -> customer_bikes(id) on delete cascade`
   - `service_date date not null`, `service_type text not null`, `mileage_km int`, `workshop_name text`, `cost_gbp numeric(10,2)`, `notes text`, `next_service_due_at date`, `created_at`
9. **`public.saved_items` (new):**
   - `id uuid PK`, `customer_id uuid FK -> customers(id) on delete cascade`, `product_id uuid FK -> products(id) on delete cascade`, `variant_id uuid nullable FK -> product_variants(id) on delete set null`
   - `created_at timestamptz default now()`, `UNIQUE(customer_id, product_id, variant_id)`
10. **`public.customer_builds` & `public.customer_build_items` (new — AI Bike Builder Ready):**
    - `customer_builds`: `id uuid PK`, `customer_id uuid FK -> customers(id) on delete cascade`, `name text not null`, `description text`, `discipline text`, `frame_product_id uuid nullable FK -> products(id)`, `frame_variant_id uuid nullable FK -> product_variants(id)`, `status text default 'draft' check (status in ('draft', 'saved', 'ordered', 'archived'))`, `compatibility_status text default 'unverified' check (compatibility_status in ('unverified', 'valid', 'warnings', 'incompatible'))`, `compatibility_notes jsonb default '[]'::jsonb`, `estimated_total_gbp numeric(10,2)`, `created_by_ai boolean default false`, `created_at`, `updated_at`
    - `customer_build_items`: `id uuid PK`, `build_id uuid FK -> customer_builds(id) on delete cascade`, `component_slot text not null` (e.g. `'frame'`, `'fork'`, `'groupset'`, `'wheelset'`, `'cockpit'`, `'tyres'`), `product_id uuid FK -> products(id)`, `variant_id uuid nullable FK -> product_variants(id)`, `qty int default 1`, `unit_price_snapshot_gbp numeric(10,2)`, `notes text`, `sort_order int default 0`
11. **`public.order_documents` (new):**
    - `id uuid PK`, `order_id uuid FK -> orders(id) on delete cascade`, `customer_id uuid FK -> customers(id) on delete cascade`
    - `doc_type text check (doc_type in ('invoice', 'receipt', 'credit_note', 'warranty_certificate'))`, `storage_bucket text not null default 'customer-documents'`, `storage_path text not null`, `file_name text not null`, `created_at timestamptz default now()`

---

## 3. Entity Relationship Summary (Customer Domain)

```
auth.users (1) ──── (0..1) customers
                              │
                              ├──< customer_addresses
                              ├──< customer_consents & customer_privacy_requests
                              ├──< orders ──< order_items (via public view without unit_cost_gbp)
                              │      ├──< order_fulfilments (tracking_number, tracking_url)
                              │      ├──< order_returns ──< order_return_items
                              │      ├──< order_refunds
                              │      └──< order_documents (private bucket signed URLs)
                              ├──< support_tickets ──< support_ticket_messages
                              ├──< saved_items ──> products / product_variants
                              ├──< customer_bikes ──< bike_maintenance_logs
                              │      └──< customer_garage_items
                              └──< customer_builds ──< customer_build_items ──> products / product_variants
```
