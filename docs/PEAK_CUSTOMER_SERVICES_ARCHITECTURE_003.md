# Peak Bikes — Customer Services Architecture 003

**Document ID:** `PEAK_CUSTOMER_SERVICES_ARCHITECTURE_003`

---

## 1. Unified Navigation Hierarchy (`AccountShell.tsx`)
- **MY ACCOUNT:** Overview (`/account`), Personal Details (`/account/profile`), Addresses (`/account/addresses`), My Orders (`/account/orders`)
- **MY OWNERSHIP:** Documents (`/account/documents`), Returns & Refunds (`/account/returns`), Support Centre (`/account/support`)
- **FUTURE:** AI Pit Crew (`Planned` indicator, disabled/non-interactive)

## 2. AI Pit Crew Architectural Readiness (`src/lib/customer/notifications.ts`)
`getCustomerPitCrewContext(customerId)` establishes the server-side read-only context boundary (recent orders, active returns, open tickets, document count) strictly scoped to `customerId`, without any LLM or chatbot implementation.
