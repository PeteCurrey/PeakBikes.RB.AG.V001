# PEAK PRODUCTION ROLLBACK PLAN (014)

**Directive:** 014  
**Principle:** Non-destructive rollback first; never drop production tables containing live post-release content without backup.

---

## 1. Application Rollback (Zero Data Loss)

If the new Vercel production deployment exhibits runtime errors or regressions:
1. In Vercel Dashboard (`peter-currey-s-projects/peak-bikes-rb-ag-v001`), promote the last known good `Ready` deployment (`dpl_3vKt7c5EZuqkdmtxvpxbsiPqcRSC`) back to Production.
2. Expected recovery time: < 1 minute (instant alias/routing switch).

---

## 2. Content Rollback (Merchandising Studio)

If an administrator publishes undesirable storefront content:
1. Open **Merchandising Studio → Revision History** (`/admin/merchandising/revisions`).
2. Restore the previous published revision — this creates a new forward revision and triggers cache revalidation without mutating historical records.

---

## 3. Database Rollback Limitations

- Because `20261221203000_merchandising_studio.sql` is **additive** (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`), rolling back the Vercel application deployment to a prior commit does **not** require dropping database tables or columns.
- Do **not** run destructive `DROP TABLE` statements if administrators have already uploaded media (`storefront_media_assets`) or created collections (`storefront_collections`).
- Only use Supabase PITR / pre-deployment snapshot restore if severe database corruption occurs, accounting for any customer orders or account changes created after cutover.
