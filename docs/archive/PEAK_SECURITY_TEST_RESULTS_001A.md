# Peak Bikes — Security Test Results 001A

**Document ID:** `PEAK_SECURITY_TEST_RESULTS_001A`  
**Execution Date:** 2026-12-21

---

## 1. Automated Quality Gates

| Gate | Command | Result | Notes |
| :--- | :--- | :--- | :--- |
| **TypeScript Check** | `npx tsc --noEmit` | **PASS (0 errors)** | Verified after all 001A edits (`tsconfig.json` has `strict: false`). |
| **Unit & Security Regression Suite** | `node --test src/lib/admin/__tests__/*.test.ts` | **PASS (57 / 57)** | 48 existing admin/commerce tests + 9 new 001A security regression tests (`security-001a.test.ts`). |
| **ESLint (Next.js 16)** | `npm run lint` (`eslint .`) | **BLOCKED UPSTREAM** | Fixed `next lint` invalid directory error by installing `eslint` + `eslint-config-next` and creating `eslint.config.mjs`. Fails at runtime with: `Error: typescript-eslint does not support TS 7.0` because repo uses `typescript@7.0.2`. |
| **Production Build (Turbopack)** | `npm run build` | **SANDBOX/ENV BLOCKED** | Turbopack worker IPC hit `connect EPERM 127.0.0.1` in this environment. |
| **Production Build (Webpack)** | `npx next build --webpack` | **PASS (70 / 70 pages)** | Verified with `BypassSandbox: true` (for `next/font/google` fetch), including `/api/admin/documents`. Emits Next.js 16 warning: `React 18 support is deprecated in Next.js 16 and will be removed in Next.js 17.` |

---

## 2. Security Regression Suite Coverage (`src/lib/admin/__tests__/security-001a.test.ts`)

1. **Valid Stripe Signature:** `payment_intent.succeeded` signed with `stripe.webhooks.generateTestHeaderString()` passes `verifyAndParseStripeWebhook()` and extracts `orderId`, `paymentIntentId`, and `amountGbp`.
2. **Missing Signature:** Returns `401` (`missing_signature`).
3. **Forged Signature & Tampered Raw Body:** Both return `401` (`invalid_signature`).
4. **Expired Timestamp:** Timestamp older than 300s tolerance returns `401` (`invalid_signature`).
5. **Missing Webhook Secret:** Returns `500` (`webhook_secret_missing`) — fail-closed.
6. **Checkout Session Expiry:** `checkout.session.expired` maps cleanly to `reservation_expired`.
7. **Document File Validation:** Rejects non-PDF/PNG/JPEG MIME types and files > 10 MB; sanitises `../` path traversal into `orders/<orderId>/<docType>/<ts>-<safeName>`.
8. **Cross-Customer Isolation:** `assertCustomerOwnsDocument()` throws on mismatched or null `documentCustomerId`.
9. **Cost-Price RBAC:** Confirms `products:cost_read` is granted to `owner` and `inventory_manager`, and denied to `catalogue_manager`, `customer_service_manager`, and `read_only`.

---

## 3. Remaining Compatibility Warnings
- **React 18 Deprecation:** `next build` warns `React 18 support is deprecated in Next.js 16 and will be removed in Next.js 17. Please upgrade to React 19.`
- **TypeScript 7.0 vs `typescript-eslint`:** `eslint-config-next` bundles `typescript-eslint` which currently rejects `typescript@7.0.2`. Upgrade `typescript-eslint` / `eslint-config-next` when TS 7 support ships, or run `eslint` with TS 6 side-by-side per `typescript-eslint` guidance.
