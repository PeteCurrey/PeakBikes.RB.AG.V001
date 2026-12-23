# PEAK LIVE SCHEMA VERIFICATION 011B-1

**Verification Method:** Live queries against `eppddahwzrfeavsyxobz.supabase.co` (`2026-12-21T20:23Z`).

| Object / Check | Result |
| :--- | :--- |
| `public.storefront_media_assets` | **EXISTS** |
| `public.storefront_collections` | **EXISTS** |
| `public.storefront_collection_products` | **EXISTS** |
| `public.storefront_merchandising_config` | **EXISTS** |
| `public.cms_pages` (`route_path`, `mobile_hero_image_url`, `hero_focal_point`, `hero_overlay`, `submitted_for_review_at`, `approved_by`, `published_version`, `row_version`) | **EXISTS** |
| `public.cms_page_revisions` (`status`, `change_summary`) | **EXISTS** |
| `public.permissions` (`cms:publish`, `media:manage`, `merchandising:manage`, module `website`) | **3 rows seeded** |
| `public.role_permissions` grants for new permissions | **11 mappings active** |
| `public.process_scheduled_cms_publications()` | **OK (`count=0` on initial probe)** |
