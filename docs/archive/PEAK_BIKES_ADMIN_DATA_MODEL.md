# Peak Bikes — Admin & Commerce Data Model

**Database:** PostgreSQL (Supabase)  
**Design Principle:** Single unified schema powering both the public storefront and the `/admin` platform. No duplicate databases or disconnected stock stores.

---

## 1. Existing Schema vs. Target Schema

`supabase/schema.sql` currently defines:
- `public.brands` (`id`, `slug`, `name`, `description`, `logo_url`, `created_at`)
- `public.categories` (`id`, `slug`, `name`, `parent_slug`, `created_at`)
- `public.products` (`id`, `slug`, `name`, `brand_id`, `category_id`, `price_gbp`, `compare_at_gbp`, `in_stock`, `is_featured`, `image_url`, `gallery`, `specs`, `description`, `created_at`)
- `public.inquiries` (`id`, `name`, `email`, `subject`, `message`, `created_at`)

All 4 existing tables are **preserved and extended** via additive migrations so existing `POST /api/inquiries` and public read contracts remain intact.

---

## 2. Entity-Relationship Overview

```
admin_users ──< admin_user_roles >── roles ──< role_permissions >── permissions
     │
     ├──< audit_logs (immutable)
     ├──< inventory_movements
     └──< purchase_orders

brands ──< products >──< product_categories >── categories (hierarchical)
              │
              ├──< product_variants (SKU, price, cost, barcode, weight)
              │         │
              │         ├──< inventory_levels (per stock_location)
              │         ├──< inventory_movements (immutable ledger)
              │         ├──< stocktake_items
              │         ├──< purchase_order_items
              │         └──< order_items (price/cost/title snapshot)
              │
              ├──< product_media (images, videos, variant-linked, alt/caption)
              ├──< product_documents (manuals, geometry PDFs)
              ├──< product_relations (related, accessory, upsell)
              └──< seo_metadata (polymorphic: product, category, brand, page)

customers ──< orders ──< order_items
    │            └──< order_returns / refunds
    ├──< inquiries (leads & enquiries unified by email)
    └──< product_reviews
```

---

## 3. Core Domain Tables

### 3.1 Identity, RBAC & Audit (PROMPT 001)
- **`roles`**: `id (uuid PK)`, `slug (text unique)`, `name (text)`, `description (text)`, `is_system (bool)`, `created_at`.
- **`permissions`**: `id (uuid PK)`, `key (text unique, e.g. 'products:cost_read')`, `module (text)`, `description (text)`.
- **`role_permissions`**: `role_id (FK)`, `permission_id (FK)` (composite PK).
- **`admin_users`**: `id (uuid PK, FK -> auth.users.id)`, `email (text unique)`, `full_name (text)`, `avatar_url (text)`, `is_active (bool)`, `mfa_required (bool)`, `last_login_at (timestamptz)`, `created_at`.
- **`admin_user_roles`**: `admin_user_id (FK)`, `role_id (FK)` (composite PK).
- **`audit_logs`** *(append-only)*: `id (uuid PK)`, `actor_id (FK -> admin_users.id)`, `actor_email (text)`, `action (text)`, `entity_type (text)`, `entity_id (text)`, `before_data (jsonb)`, `after_data (jsonb)`, `ip_address (inet)`, `created_at (timestamptz default now())`.

### 3.2 Catalogue, Cycling Attributes & Merchandising (PROMPT 002)
- **`brands`** *(extend existing)*: add `website_url`, `sort_order (int default 0)`, `is_active (bool default true)`, `updated_at`.
- **`categories`** *(extend existing)*: add `parent_id (uuid FK -> categories.id)`, `description`, `image_url`, `sort_order (int default 0)`, `is_active (bool default true)`, `updated_at`.
- **`products`** *(extend existing)*: add `product_type (enum: 'bicycle' | 'component' | 'accessory')`, `subtype (text, e.g. 'full-suspension', 'ebike', 'fork', 'helmet')`, `status (enum: 'draft' | 'published' | 'scheduled' | 'archived')`, `published_at (timestamptz)`, `scheduled_publish_at (timestamptz)`, `tax_class_id (FK)`, `short_description (text)`, `highlights (jsonb)`, `specs (jsonb)`, `geometry (jsonb)`, `compatibility (jsonb)`, `tags (text[])`, `merchandising_flags (jsonb: featured, best_seller, new_arrival, on_sale, homepage)`, `promo_schedule (jsonb)`, `updated_at`.
- **`product_categories`**: `product_id (FK)`, `category_id (FK)`, `is_primary (bool)` — supports assigning multiple categories per product.
- **`collections`** & **`collection_products`**: curated merchandising groups (e.g., "Autumn Trail Deals", "Enduro Race Ready").
- **`product_variants`**: `id (uuid PK)`, `product_id (FK)`, `sku (text unique not null)`, `barcode_gtin (text)`, `title (text, e.g. 'Medium / Carbon Black')`, `option_values (jsonb: {"size": "M", "colour": "Carbon Black", "wheel_size": "29\""})`, `price_gbp (numeric(10,2) not null)`, `compare_at_gbp (numeric(10,2))`, `cost_price_gbp (numeric(10,2))`, `weight_grams (int)`, `shipping_class (text)`, `is_active (bool default true)`, `sort_order (int)`, `created_at`, `updated_at`.
- **`product_media`**: `id (uuid PK)`, `product_id (FK)`, `variant_id (uuid nullable FK)`, `media_type (enum: 'image' | 'video')`, `storage_path (text)`, `url (text not null)`, `alt_text (text)`, `caption (text)`, `is_primary (bool default false)`, `sort_order (int default 0)`.
- **`product_documents`**: `id (uuid PK)`, `product_id (FK)`, `title (text)`, `doc_type (enum: 'manual' | 'geometry_chart' | 'warranty' | 'spec_sheet')`, `url (text not null)`, `file_size_bytes (bigint)`.
- **`product_relations`**: `product_id (FK)`, `related_product_id (FK)`, `relation_type (enum: 'related' | 'recommended_accessory' | 'upsell')`, `sort_order (int)`.

### 3.3 Inventory, Locations & Procurement (PROMPT 003)
- **`stock_locations`**: `id (uuid PK)`, `code (text unique, e.g. 'main-warehouse')`, `name (text)`, `address (jsonb)`, `is_default (bool)`, `is_active (bool)`.
- **`inventory_levels`**: `id (uuid PK)`, `variant_id (FK -> product_variants.id)`, `location_id (FK -> stock_locations.id)`, `on_hand (int not null default 0)`, `reserved (int not null default 0)`, `incoming (int not null default 0)`, `damaged (int not null default 0)`, `quarantined (int not null default 0)`, `reorder_point (int default 2)`, `reorder_quantity (int default 5)`, `updated_at`, `UNIQUE(variant_id, location_id)`, `CHECK (reserved + damaged + quarantined <= on_hand)`.
  - **Stock Bucket Definitions:**
    - `on_hand`: Total physical units physically present at the location.
    - `reserved`: Units allocated to pending/confirmed unfulfilled customer orders (cannot be sold again).
    - `damaged`: Units physically present but unsellable due to damage.
    - `quarantined`: Units held for safety/quality inspection (e.g., returns awaiting assessment).
    - `incoming`: Units on `submitted` or `partially_received` purchase orders (strictly excluded from `available_to_sell`).
    - `available_to_sell`: Generated column `GREATEST(0, on_hand - reserved - damaged - quarantined)`.
- **`inventory_movements`** *(immutable ledger)*: `id (uuid PK)`, `variant_id (FK)`, `location_id (FK)`, `movement_type (enum: 'goods_received' | 'order_allocation' | 'order_cancellation' | 'customer_return' | 'supplier_return' | 'stock_correction' | 'stocktake_adjustment' | 'damaged' | 'transfer_out' | 'transfer_in')`, `qty_before (int)`, `qty_change (int)`, `qty_after (int)`, `reason (text)`, `reference_type (text: 'order' | 'purchase_order' | 'stocktake' | 'manual')`, `reference_id (uuid)`, `actor_id (FK -> admin_users.id)`, `created_at (timestamptz default now())`.
- **`stocktakes`** & **`stocktake_items`**: session tracking (`draft`, `in_progress`, `submitted`), `location_id`, `system_qty`, `counted_qty`, `discrepancy`, `submitted_by`, `submitted_at`.
- **`suppliers`**: `id (uuid PK)`, `name (text not null)`, `account_ref (text)`, `contact_name`, `email`, `phone`, `website`, `payment_terms (text)`, `lead_time_days (int)`, `notes (text)`, `is_active (bool default true)`, `created_at`.
- **`supplier_products`**: `id (uuid PK)`, `supplier_id (FK)`, `variant_id (FK)`, `supplier_sku (text)`, `last_cost_gbp (numeric(10,2))`, `min_order_qty (int default 1)`, `is_preferred (bool default false)`.
- **`purchase_orders`**: `id (uuid PK)`, `po_number (text unique)`, `supplier_id (FK)`, `location_id (FK)`, `status (enum: 'draft' | 'submitted' | 'partially_received' | 'received' | 'cancelled')`, `expected_delivery_date (date)`, `notes (text)`, `created_by (FK -> admin_users.id)`, `created_at`, `updated_at`.
- **`purchase_order_items`**: `id (uuid PK)`, `purchase_order_id (FK)`, `variant_id (FK)`, `qty_ordered (int)`, `qty_received (int default 0)`, `unit_cost_gbp (numeric(10,2))`.

### 3.4 Orders, Customers, Leads, CMS, SEO & Promotions (Future Phases)
- **`customers`**: `id (uuid PK)`, `email (text unique not null)`, `first_name`, `last_name`, `phone`, `marketing_opt_in (bool)`, `tags (text[])`, `notes (text)`, `created_at`.
- **`inquiries`** *(extend existing)*: add `customer_id (uuid nullable FK -> customers.id)`, `status (enum: 'new' | 'in_progress' | 'qualified' | 'resolved' | 'archived')`, `assigned_to (FK -> admin_users.id)`, `source (text: 'contact_form' | 'newsletter' | 'finance_enquiry' | 'cycle_to_work')`.
- **`orders`** & **`order_items`** & **`returns_refunds`**: immutable snapshots of SKU, name, price, cost, tax, plus transactional reservation/release via Postgres RPCs.
- **`seo_metadata`**: `entity_type`, `entity_id`, `meta_title`, `meta_description`, `canonical_url`, `og_image_url`, `robots_index (bool)`, `schema_json (jsonb)`.
- **`cms_pages`**, **`navigation_menus`**, **`homepage_sections`**, **`discounts`**, **`campaigns`**, **`product_reviews`**, **`store_settings`**, **`tax_classes`**, **`shipping_methods`**.
