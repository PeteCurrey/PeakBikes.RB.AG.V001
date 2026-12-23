-- Phase 4: catalogue search on the server, all-or-nothing product import, publish checks,
-- delivery rules by item and area, and which products we can fit.

-- 1. Columns ---------------------------------------------------------------------------------

-- Who says we may use a picture. Empty means nobody has confirmed it.
alter table public.product_media add column if not exists rights_basis text check (rights_basis in ('own', 'supplier'));

-- Empty: decided by the product's kind. 'none': we do not fit this one.
alter table public.products add column if not exists fitting_type text;

create index if not exists idx_products_published on public.products (published_at desc) where status = 'published';
create index if not exists idx_product_variants_product on public.product_variants (product_id);
create index if not exists idx_product_variants_barcode on public.product_variants (barcode_gtin) where barcode_gtin is not null;
create index if not exists idx_supplier_products_sku on public.supplier_products (supplier_id, supplier_sku);

-- 2. Which jobs fit which products -------------------------------------------------------------

create table if not exists public.fitting_map (
  subtype text primary key,
  fits_product_type text not null,
  updated_at timestamptz not null default now()
);
alter table public.fitting_map enable row level security;

insert into public.fitting_map (subtype, fits_product_type) values
  ('brake-pads', 'brake-pads'), ('disc-rotors', 'disc-rotors'), ('brakes', 'brakes'),
  ('rear-derailleurs', 'rear-derailleurs'), ('front-derailleurs', 'front-derailleurs'), ('shifters', 'shifters'),
  ('chains', 'chains'), ('cassettes', 'cassettes'), ('chainrings', 'chainrings'), ('cranksets', 'cranksets'),
  ('bottom-brackets', 'bottom-brackets'), ('tyres', 'tyres'), ('tyre-inserts', 'tyre-inserts'),
  ('dropper-posts', 'dropper-posts'), ('shocks', 'shocks'), ('suspension', 'shocks'), ('headsets', 'headsets'),
  ('pedals', 'pedals'), ('handlebars', 'handlebars'), ('stems', 'stems'), ('grips', 'grips'), ('bar-tape', 'bar-tape'),
  ('seatposts', 'seatposts'), ('fork', 'forks'), ('forks', 'forks'), ('mudguards', 'mudguards'), ('racks', 'racks')
on conflict (subtype) do nothing;

-- 3. Publish checks -----------------------------------------------------------------------------

create or replace function public.product_publish_problems(p_product_id uuid)
returns text[]
language sql stable security definer set search_path = ''
as $$
  select array_remove(array[
    case when p.brand_id is null then 'a brand' end,
    case when not exists (select 1 from public.product_variants v where v.product_id = p.id and v.is_active) then 'at least one active variant' end,
    case when exists (select 1 from public.product_variants v where v.product_id = p.id and v.is_active and coalesce(btrim(v.barcode_gtin), '') = '')
      and coalesce(btrim(p.specs->>'MPN'), '') = '' then 'a barcode on every variant, or an MPN' end,
    case when exists (select 1 from public.product_variants v where v.product_id = p.id and v.is_active and v.cost_price_gbp is null) then 'a cost price on every variant' end,
    case when exists (select 1 from public.product_variants v where v.product_id = p.id and v.is_active and coalesce(v.compare_at_gbp, p.compare_at_gbp) is null) then 'an RRP' end,
    case when exists (select 1 from public.product_variants v where v.product_id = p.id and v.is_active and v.price_gbp <= 0) then 'a price on every variant' end,
    case when exists (select 1 from public.product_variants v where v.product_id = p.id and v.is_active and coalesce(btrim(v.shipping_class), '') = '') then 'a delivery class on every variant' end,
    case when not exists (select 1 from public.product_media m where m.product_id = p.id and m.media_type = 'image') then 'an image'
      when exists (select 1 from public.product_media m where m.product_id = p.id and m.rights_basis is null) then 'confirmation that we may use every image' end,
    case when not exists (select 1 from jsonb_each_text(coalesce(p.specs, '{}'::jsonb)) s where s.key <> 'MPN' and btrim(s.value) <> '') then 'a specification' end
  ], null)
  from public.products p where p.id = p_product_id;
$$;

-- However a product is published, it has to be complete first.
create or replace function public.check_product_before_publish()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_missing text[];
begin
  v_missing := public.product_publish_problems(new.id);
  if cardinality(v_missing) > 0 then
    raise exception '% cannot be published yet. It needs: %.', new.name, array_to_string(v_missing, '; ')
      using errcode = 'check_violation';
  end if;
  return null;
end;
$$;
create trigger trg_check_product_before_publish after update of status on public.products
  for each row when (new.status in ('published', 'scheduled') and old.status not in ('published', 'scheduled'))
  execute function public.check_product_before_publish();

-- 4. Product import ------------------------------------------------------------------------------
-- Finds an item by barcode, then supplier code, then our own SKU. Never by name.
-- One bad row stops the whole file: the error detail lists every problem found.

create or replace function public.import_products(p_rows jsonb, p_actor uuid default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  r jsonb;
  v_errors jsonb := '[]';
  v_created int := 0;
  v_updated int := 0;
  v_new_products int := 0;
  v_variant public.product_variants;
  v_product public.products;
  v_brand uuid;
  v_category uuid;
  v_supplier public.suppliers;
  v_ids uuid[];
  v_is_new boolean;
  v_location uuid;
  v_stock int;
  v_url text;
  v_publish uuid[] := '{}';
  v_missing text[];
  v_status text;
begin
  select id into v_location from public.stock_locations where is_default;

  for r in select * from jsonb_array_elements(p_rows) loop
    begin
      v_brand := null; v_category := null; v_supplier := null; v_variant := null; v_product := null;

      if r ? 'brand' then
        select id into v_brand from public.brands where lower(name) = lower(r->>'brand') or slug = lower(r->>'brand') limit 1;
        if v_brand is null then raise exception 'brand|No brand called "%". Add it under Brands first.', r->>'brand'; end if;
      end if;
      if r ? 'category' then
        select id into v_category from public.categories where slug = lower(r->>'category') or lower(name) = lower(r->>'category') limit 1;
        if v_category is null then raise exception 'category|No category called "%".', r->>'category'; end if;
      end if;
      if r ? 'supplier' then
        select * into v_supplier from public.suppliers where lower(name) = lower(r->>'supplier') limit 1;
        if v_supplier.id is null then raise exception 'supplier|No supplier called "%". Add it under Suppliers first.', r->>'supplier'; end if;
      end if;

      select array_agg(distinct m.id) into v_ids from (
        select v.id from public.product_variants v where r ? 'barcode' and v.barcode_gtin = r->>'barcode'
        union all
        select sp.variant_id from public.supplier_products sp
        where r ? 'supplier_sku' and sp.supplier_id = v_supplier.id and sp.supplier_sku = r->>'supplier_sku'
        union all
        select v.id from public.product_variants v where r ? 'sku' and v.sku = r->>'sku'
      ) m;
      if cardinality(v_ids) > 1 then
        raise exception 'barcode|The barcode, supplier code and SKU belong to different products.';
      end if;
      if cardinality(v_ids) = 1 then
        select * into v_variant from public.product_variants where id = v_ids[1] for update;
        if r ? 'barcode' and v_variant.barcode_gtin is not null and v_variant.barcode_gtin <> r->>'barcode' then
          raise exception 'barcode|This item already has the barcode %.', v_variant.barcode_gtin;
        end if;
        select * into v_product from public.products where id = v_variant.product_id;
      elsif r ? 'slug' then
        select * into v_product from public.products where slug = r->>'slug';
      end if;
      v_is_new := v_variant.id is null;

      if v_product.id is null then
        if not (r ? 'slug' and r ? 'name' and r ? 'price') then
          raise exception 'slug|Nothing matches this row. A new product needs a slug, name and price.';
        end if;
        insert into public.products (slug, name, product_type, status, price_gbp, in_stock)
        values (r->>'slug', r->>'name', coalesce(r->>'product_type', 'component'), 'draft', (r->>'price')::numeric, true)
        returning * into v_product;
        v_new_products := v_new_products + 1;
      end if;
      if v_is_new and not (r ? 'sku' and r ? 'price') then
        raise exception 'sku|A new item needs a SKU and price.';
      end if;

      -- A blank cell never clears what is already there.
      v_status := r->>'status';
      update public.products set
        name = coalesce(r->>'name', name),
        product_type = coalesce(r->>'product_type', product_type),
        subtype = coalesce(r->>'subtype', subtype),
        brand_id = coalesce(v_brand, brand_id),
        category_id = coalesce(v_category, category_id),
        price_gbp = coalesce((r->>'price')::numeric, price_gbp),
        compare_at_gbp = coalesce((r->>'rrp')::numeric, compare_at_gbp),
        tax_class = coalesce(r->>'tax_class', tax_class),
        short_description = coalesce(r->>'short_description', short_description),
        description = coalesce(r->>'description', description),
        specs = coalesce(specs, '{}'::jsonb) || coalesce(r->'specs', '{}'::jsonb),
        geometry = coalesce(geometry, '{}'::jsonb) || coalesce(r->'geometry', '{}'::jsonb),
        tags = case when r ? 'tags' then array(select jsonb_array_elements_text(r->'tags')) else tags end,
        status = case when v_status in ('draft', 'archived') then v_status else status end,
        updated_at = now()
      where id = v_product.id;
      if v_status = 'published' then v_publish := array_append(v_publish, v_product.id); end if;

      if v_is_new then
        insert into public.product_variants (product_id, sku, title, price_gbp, option_values)
        values (v_product.id, r->>'sku', coalesce(r->>'variant_title', 'Standard'), (r->>'price')::numeric, coalesce(r->'options', '{}'::jsonb))
        returning * into v_variant;
        v_created := v_created + 1;
      else
        v_updated := v_updated + 1;
      end if;
      update public.product_variants set
        sku = coalesce(r->>'sku', sku),
        barcode_gtin = coalesce(r->>'barcode', barcode_gtin),
        title = coalesce(r->>'variant_title', title),
        option_values = coalesce(option_values, '{}'::jsonb) || coalesce(r->'options', '{}'::jsonb),
        price_gbp = coalesce((r->>'price')::numeric, price_gbp),
        compare_at_gbp = coalesce((r->>'rrp')::numeric, compare_at_gbp),
        cost_price_gbp = coalesce((r->>'cost')::numeric, cost_price_gbp),
        weight_grams = coalesce((r->>'weight_grams')::int, weight_grams),
        shipping_class = coalesce(r->>'shipping_class', shipping_class),
        updated_at = now()
      where id = v_variant.id;

      -- Our own stock only. The change is written to the stock history.
      if r ? 'stock' then
        if v_location is null then raise exception 'stock|No default stock location is set.'; end if;
        select coalesce(sum(on_hand), 0) into v_stock from public.inventory_levels where variant_id = v_variant.id and location_id = v_location;
        if v_stock <> (r->>'stock')::int then
          perform public.adjust_inventory_stock(v_variant.id, v_location, 'stock_correction', (r->>'stock')::int - v_stock, 'Product import', p_actor, 'manual', null);
        end if;
      end if;

      if v_supplier.id is not null then
        insert into public.supplier_products as sp (supplier_id, variant_id, supplier_sku, barcode, last_cost_gbp, rrp_gbp)
        values (v_supplier.id, v_variant.id, r->>'supplier_sku', r->>'barcode', (r->>'cost')::numeric, (r->>'rrp')::numeric)
        on conflict (supplier_id, variant_id) do update set
          supplier_sku = coalesce(excluded.supplier_sku, sp.supplier_sku), barcode = coalesce(excluded.barcode, sp.barcode),
          last_cost_gbp = coalesce(excluded.last_cost_gbp, sp.last_cost_gbp), rrp_gbp = coalesce(excluded.rrp_gbp, sp.rrp_gbp), updated_at = now();
      end if;

      for v_url in select jsonb_array_elements_text(coalesce(r->'images', '[]'::jsonb)) loop
        update public.product_media set rights_basis = coalesce(r->>'image_rights', rights_basis) where product_id = v_product.id and url = v_url;
        if not found then
          insert into public.product_media (product_id, url, alt_text, is_primary, sort_order, rights_basis)
          select v_product.id, v_url, coalesce(r->>'name', v_product.name), count(*) = 0, count(*), r->>'image_rights'
          from public.product_media where product_id = v_product.id;
        end if;
      end loop;
      update public.products set image_url = (select url from public.product_media where product_id = v_product.id order by is_primary desc, sort_order limit 1)
      where id = v_product.id and image_url is null;
    exception when others then
      v_errors := v_errors || jsonb_build_object(
        'row', (r->>'row')::int,
        'field', case when sqlerrm ~ '^[a-z_]+\|' then split_part(sqlerrm, '|', 1) else 'row' end,
        'message', case when sqlerrm ~ '^[a-z_]+\|' then split_part(sqlerrm, '|', 2) else sqlerrm end);
    end;
  end loop;

  -- Publishing waits until every size of a product has been read.
  for v_product in select * from public.products where id = any(v_publish) and status <> 'published' loop
    v_missing := public.product_publish_problems(v_product.id);
    if cardinality(v_missing) > 0 then
      v_errors := v_errors || jsonb_build_object('row', null, 'field', 'status',
        'message', format('%s cannot be published yet. It needs: %s.', v_product.name, array_to_string(v_missing, '; ')));
    elsif jsonb_array_length(v_errors) = 0 then
      update public.products set status = 'published', published_at = coalesce(published_at, now()) where id = v_product.id;
    end if;
  end loop;

  if jsonb_array_length(v_errors) > 0 then
    raise exception 'Nothing was imported' using errcode = 'data_exception', detail = v_errors::text;
  end if;
  return jsonb_build_object('created', v_created, 'updated', v_updated, 'products', v_new_products);
end;
$$;

-- 5. Supplier stock file -----------------------------------------------------------------------------
-- Matches by barcode or supplier code. A full file also marks what it leaves out as gone.

create or replace function public.import_supplier_stock(p_supplier_id uuid, p_rows jsonb, p_checked_at timestamptz, p_full boolean default true)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  r jsonb;
  v_ids uuid[];
  v_matched uuid[] := '{}';
  v_unknown int := 0;
  v_clashes int := 0;
  v_gone int := 0;
begin
  perform 1 from public.suppliers where id = p_supplier_id for update;
  if not found then raise exception 'Supplier not found'; end if;
  if p_checked_at > now() + interval '5 minutes' then raise exception 'The stock date is in the future'; end if;

  for r in select * from jsonb_array_elements(p_rows) loop
    select array_agg(distinct m.id) into v_ids from (
      select v.id from public.product_variants v where r ? 'barcode' and v.barcode_gtin = r->>'barcode'
      union all
      select sp.variant_id from public.supplier_products sp where r ? 'supplier_sku' and sp.supplier_id = p_supplier_id and sp.supplier_sku = r->>'supplier_sku'
    ) m;
    if v_ids is null then v_unknown := v_unknown + 1; continue; end if;
    if cardinality(v_ids) > 1 then v_clashes := v_clashes + 1; continue; end if;

    insert into public.supplier_products as sp (supplier_id, variant_id, supplier_sku, barcode, stock_level, stock_checked_at, lead_time_days, last_cost_gbp, rrp_gbp)
    values (p_supplier_id, v_ids[1], r->>'supplier_sku', r->>'barcode', (r->>'stock')::int, p_checked_at,
      (r->>'lead_time_days')::int, (r->>'cost')::numeric, (r->>'rrp')::numeric)
    on conflict (supplier_id, variant_id) do update set
      supplier_sku = coalesce(excluded.supplier_sku, sp.supplier_sku), barcode = coalesce(excluded.barcode, sp.barcode),
      stock_level = excluded.stock_level, stock_checked_at = excluded.stock_checked_at,
      lead_time_days = coalesce(excluded.lead_time_days, sp.lead_time_days),
      last_cost_gbp = coalesce(excluded.last_cost_gbp, sp.last_cost_gbp), rrp_gbp = coalesce(excluded.rrp_gbp, sp.rrp_gbp), updated_at = now()
    where sp.stock_checked_at is null or sp.stock_checked_at <= excluded.stock_checked_at;
    v_matched := array_append(v_matched, v_ids[1]);
  end loop;

  -- A file that matches nothing is the wrong file, not an empty warehouse.
  if cardinality(v_matched) = 0 then raise exception 'No row matched a product we sell. Nothing was changed.'; end if;

  if p_full then
    update public.supplier_products set stock_level = 0, stock_checked_at = p_checked_at, updated_at = now()
    where supplier_id = p_supplier_id and stock_level is not null and not (variant_id = any(v_matched)) and stock_checked_at < p_checked_at;
    get diagnostics v_gone = row_count;
  end if;

  update public.suppliers set last_import_at = now(), updated_at = now(),
    last_import_status = format('%s matched, %s not sold by us, %s unclear', cardinality(v_matched), v_unknown, v_clashes)
  where id = p_supplier_id;
  return jsonb_build_object('matched', cardinality(v_matched), 'unknown', v_unknown, 'unclear', v_clashes, 'gone', v_gone);
end;
$$;

-- 6. Catalogue search ----------------------------------------------------------------------------------
-- p: types[], kinds[], brand, q, sale, filters {key: [values]}, facets[] (specification names),
--    min, max, stock ('now' ours, 'any' ours or a supplier's), sort, limit, offset.
-- A filter key is 'brand', 'spec:<name>' or 'option:<name>'. A facet counts what each choice
-- would give with every other filter still on.

create or replace function public.search_catalogue(p jsonb)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with base as materialized (
    select p1.id, p1.name, p1.is_featured, coalesce(p1.published_at, p1.created_at) as added, p1.specs,
      b.slug as brand_slug, b.name as brand_name, coalesce(v.price, p1.price_gbp) as price, coalesce(v.stock, false) as own_stock,
      coalesce(v.orderable, false) as orderable
    from public.products p1
    left join public.brands b on b.id = p1.brand_id
    left join public.categories c on c.id = p1.category_id
    left join lateral (
      select min(pv.price_gbp) as price, bool_or(coalesce(pv.compare_at_gbp, p1.compare_at_gbp) > pv.price_gbp) as sale,
        string_agg(pv.sku || ' ' || coalesce(pv.barcode_gtin, ''), ' ') as codes,
        bool_or(exists (select 1 from public.inventory_levels l where l.variant_id = pv.id and l.available_to_sell > 0)) as stock,
        bool_or(exists (select 1 from public.supplier_products sp join public.suppliers s on s.id = sp.supplier_id
          where sp.variant_id = pv.id and sp.stock_level > 0 and s.is_active and s.sells_online
            and sp.stock_checked_at > now() - make_interval(hours => s.stock_max_age_hours))) as orderable
      from public.product_variants pv where pv.product_id = p1.id and pv.is_active
    ) v on true
    where p1.status = 'published'
      and (not p ? 'types' or p1.product_type in (select jsonb_array_elements_text(p->'types')))
      and (not p ? 'kinds' or p1.subtype in (select jsonb_array_elements_text(p->'kinds')) or c.slug in (select jsonb_array_elements_text(p->'kinds')))
      and (not p ? 'brand' or b.slug = p->>'brand')
      and (not coalesce((p->>'sale')::boolean, false) or coalesce(v.sale, p1.compare_at_gbp > p1.price_gbp))
      and (not p ? 'q' or not exists (
        select 1 from regexp_split_to_table(lower(btrim(p->>'q')), '\s+') as word
        where word <> '' and position(word in lower(concat_ws(' ', p1.name, b.name, replace(p1.subtype, '-', ' '), c.name, v.codes, array_to_string(p1.tags, ' ')))) = 0
      ))
  ),
  attrs as materialized (
    select id, 'brand' as k, brand_slug as v, brand_name as label from base where brand_slug is not null
    union all
    select base.id, 'spec:' || s.key, btrim(s.value), btrim(s.value) from base, jsonb_each_text(coalesce(base.specs, '{}'::jsonb)) s
    where btrim(s.value) <> '' and s.key in (select jsonb_array_elements_text(coalesce(p->'facets', '[]'::jsonb)))
    union
    select base.id, 'option:' || lower(o.key), btrim(o.value), btrim(o.value)
    from base join public.product_variants pv on pv.product_id = base.id and pv.is_active, jsonb_each_text(coalesce(pv.option_values, '{}'::jsonb)) o
    where btrim(o.value) <> ''
  ),
  wanted as (
    select f.key as k, jsonb_array_elements_text(f.value) as v from jsonb_each(coalesce(p->'filters', '{}'::jsonb)) f
  ),
  hits as (
    select a.id, array_agg(distinct a.k) as ks from attrs a join wanted w on w.k = a.k and w.v = a.v group by a.id
  ),
  rows as materialized (
    select base.*,
      array(select distinct w.k from wanted w where not (w.k = any(coalesce(h.ks, '{}'))))
      || case when (p ? 'min' and base.price < (p->>'min')::numeric) or (p ? 'max' and base.price > (p->>'max')::numeric) then array['price'] else '{}'::text[] end
      || case when (p->>'stock' = 'now' and not own_stock) or (p->>'stock' = 'any' and not own_stock and not orderable) then array['stock'] else '{}'::text[] end as fails
    from base left join hits h on h.id = base.id
  ),
  matched as (select * from rows where fails = '{}'),
  paged as (
    select id, row_number() over (order by
      case when p ? 'q' and lower(name) like lower(btrim(p->>'q')) || '%' then 0 else 1 end,
      case p->>'sort' when 'price-asc' then price end asc,
      case p->>'sort' when 'price-desc' then price end desc,
      case when p->>'sort' = 'newest' then added end desc,
      is_featured desc, own_stock desc, orderable desc, added desc, id) as n
    from matched
  )
  select jsonb_build_object(
    'total', (select count(*) from matched),
    'section_total', (select count(*) from base),
    'ids', coalesce((select jsonb_agg(id order by n) from paged
      where n > coalesce((p->>'offset')::int, 0) and n <= coalesce((p->>'offset')::int, 0) + coalesce((p->>'limit')::int, 24)), '[]'::jsonb),
    'price', (select jsonb_build_object('min', floor(min(price)), 'max', ceil(max(price))) from rows where fails <@ array['price']),
    'stock', (select jsonb_build_object('now', count(*) filter (where own_stock), 'any', count(*) filter (where own_stock or orderable)) from rows where fails <@ array['stock']),
    'facets', coalesce((select jsonb_object_agg(k, options) from (
      select f.k, jsonb_agg(jsonb_build_object('value', f.v, 'label', f.label, 'count', f.n) order by f.n desc, f.label) as options
      from (
        select a.k, a.v, min(a.label) as label, count(distinct a.id) filter (where r.fails <@ array[a.k]) as n
        from attrs a join rows r on r.id = a.id group by a.k, a.v
      ) f group by f.k
    ) g), '{}'::jsonb)
  );
$$;

-- How many products are in each kind, so menus and tiles can leave empty ones out.
create or replace function public.catalogue_counts()
returns table (product_type text, subtype text, brand_slug text, products int)
language sql stable security definer set search_path = ''
as $$
  select p.product_type, p.subtype, b.slug, count(*)::int
  from public.products p left join public.brands b on b.id = p.brand_id
  where p.status = 'published' group by 1, 2, 3;
$$;

-- 7. Delivery rules --------------------------------------------------------------------------------------
-- A price row covers one area and some delivery classes. No row means we do not deliver it there
-- online: the customer can collect it or ask us. No bike or remote price is set until Pete gives one.

alter table public.shipping_zones
  add column if not exists postcode_prefixes text[] not null default '{}',
  add column if not exists sort_order int not null default 100;
alter table public.shipping_methods
  add column if not exists shipping_classes text[] not null default '{standard}',
  add column if not exists per_item boolean not null default false,
  add column if not exists delivery_days_min int check (delivery_days_min >= 0),
  add column if not exists delivery_days_max int check (delivery_days_max >= delivery_days_min);

insert into public.shipping_zones (code, name, countries, postcode_prefixes, sort_order) values
  ('northern-ireland', 'Northern Ireland', '{GB}', '{BT}', 10),
  ('highlands-islands', 'the Scottish Highlands and islands', '{GB}',
    '{HS,ZE,IV,KW,KA27,KA28,PA20-49,PA60-78,PH17-26,PH30-44,PH49-50}', 20),
  ('other-islands', 'the Isle of Wight, Scilly, Isle of Man and Channel Islands', '{GB}', '{PO30-41,TR21-25,IM,JE,GY}', 30)
on conflict (code) do nothing;
update public.shipping_zones set sort_order = 1000 where code = 'uk-mainland';

create table if not exists public.shop_settings (
  id boolean primary key default true check (id),
  collection_enabled boolean not null default true,
  -- Days added to a supplier's own time before we book a fitting.
  supplier_buffer_days int not null default 1 check (supplier_buffer_days between 0 and 30),
  -- Time kept free in the workshop when a customer collects a new bike. 0 turns appointments off.
  bike_handover_minutes int not null default 30 check (bike_handover_minutes between 0 and 240),
  updated_at timestamptz not null default now()
);
alter table public.shop_settings enable row level security;
insert into public.shop_settings default values on conflict (id) do nothing;

-- 8. Stock alerts -------------------------------------------------------------------------------------------

alter table public.back_in_stock_subscriptions add column if not exists consented_at timestamptz;

create or replace function public.stock_alerts_due(p_limit int default 100)
returns table (id uuid, email text, product_name text, variant_title text, slug text)
language sql stable security definer set search_path = ''
as $$
  select a.id, a.email, p.name, v.title, p.slug
  from public.back_in_stock_subscriptions a
  join public.product_variants v on v.id = a.variant_id and v.is_active
  join public.products p on p.id = v.product_id and p.status = 'published'
  where a.notified_at is null and a.consented_at is not null
    and exists (select 1 from public.variant_supply(array[v.id]) s where s.supply in ('stock', 'supplier'))
  order by a.created_at limit p_limit;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'product_publish_problems(uuid)', 'check_product_before_publish()', 'import_products(jsonb, uuid)',
    'import_supplier_stock(uuid, jsonb, timestamptz, boolean)', 'search_catalogue(jsonb)', 'catalogue_counts()', 'stock_alerts_due(int)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
