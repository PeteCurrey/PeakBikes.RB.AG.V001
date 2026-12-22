# PEAK MERCHANDISING PERMISSIONS 011

Integrated into [src/lib/admin/permissions.ts](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/src/lib/admin/permissions.ts) without creating a parallel permission system.

| Permission | Purpose | Assigned Roles |
| :--- | :--- | :--- |
| `cms:read` | View Merchandising Studio pages, revisions, and preview drafts | `owner`, `store_manager`, `catalogue_manager`, `marketing_seo_manager`, `read_only` |
| `cms:write` | Save drafts, edit structured blocks, submit for review | `owner`, `store_manager`, `marketing_seo_manager` |
| `cms:publish` | Publish live, schedule publication, restore revisions | `owner`, `store_manager`, `marketing_seo_manager` |
| `media:manage` | Upload, edit metadata, and safely delete media assets | `owner`, `store_manager`, `catalogue_manager`, `marketing_seo_manager` |
| `merchandising:manage` | Manage featured products, brands, and curated collections | `owner`, `store_manager`, `catalogue_manager`, `marketing_seo_manager` |
| `seo:write` | Manage page SEO & Open Graph metadata | `owner`, `store_manager`, `marketing_seo_manager` |

All mutations enforce `requireAdminSession(...)` server-side and record entries via `recordAuditLog(...)`.
