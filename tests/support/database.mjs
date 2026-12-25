/**
 * In-memory Postgres built from supabase/migrations. Needs no keys and no network.
 * The stub stands in for the parts Supabase provides (roles, auth and storage).
 */
import fs from 'node:fs'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist'

const SUPABASE_STUB = `create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create table auth.users(id uuid primary key default gen_random_uuid(), email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb, raw_app_meta_data jsonb, created_at timestamptz default now());
create table auth.mfa_factors(id uuid, user_id uuid, status text);
create function auth.uid() returns uuid language sql as $$select null::uuid$$; create function auth.jwt() returns jsonb language sql as $$select '{}'::jsonb$$; create function auth.role() returns text language sql as $$select 'anon'$$; create function auth.email() returns text language sql as $$select ''$$;
create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[],owner uuid,created_at timestamptz,updated_at timestamptz);
create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text,owner uuid,metadata jsonb); alter table storage.objects enable row level security;
create function storage.foldername(n text) returns text[] language sql as $$select string_to_array(n,'/')$$;
create schema extensions;`

export async function createTestDatabase() {
  const db = await PGlite.create({ extensions: { pgcrypto, btree_gist } })
  await db.exec(SUPABASE_STUB)
  const dir = path.resolve('supabase/migrations')
  for (const file of fs.readdirSync(dir).filter((f) => /^\d+_.*\.sql$/.test(f)).sort()) {
    try {
      await db.exec(fs.readFileSync(path.join(dir, file), 'utf8'))
    } catch (error) {
      throw new Error(`${file}: ${error.message}`)
    }
  }
  return db
}

/** Made-up catalogue: a tyre in S (3 in stock) and L (1), and a zero-rated helmet (5). */
export async function seedCatalogue(db) {
  await db.exec(`
    insert into products (id, slug, name, product_type, status, price_gbp, in_stock, tax_class) values
      ('10000000-0000-4000-8000-000000000001','test-jersey','Test Jersey','accessory','published',20,true,'standard_vat_20'),
      ('10000000-0000-4000-8000-000000000002','test-helmet','Test Helmet','accessory','published',30,true,'zero_rated_0');
    insert into product_variants (id, product_id, sku, title, price_gbp, option_values) values
      ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','TJ-S','S',20,'{"size":"S"}'),
      ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','TJ-L','L',25,'{"size":"L"}'),
      ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000002','TH-1','Standard',30,'{}');
  `)
  const { rows } = await db.query('select id from stock_locations where is_default')
  const location = rows[0].id
  for (const [n, qty] of [[1, 3], [2, 1], [3, 5]]) {
    await db.query(
      `insert into inventory_levels (variant_id, location_id, on_hand) values ($1,$2,$3)
       on conflict (variant_id, location_id) do update set on_hand = excluded.on_hand`,
      [`20000000-0000-4000-8000-00000000000${n}`, location, qty]
    )
  }
  return { location, small: '20000000-0000-4000-8000-000000000001', large: '20000000-0000-4000-8000-000000000002', helmet: '20000000-0000-4000-8000-000000000003' }
}
