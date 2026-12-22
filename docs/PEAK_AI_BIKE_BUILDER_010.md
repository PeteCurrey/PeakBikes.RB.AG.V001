# PEAK AI BIKE BUILDER — CD-010

## 1. Capabilities (`src/lib/chatbot/builder.ts` & `src/components/builder/UnifiedBikeBuilder.tsx`)
- **Route:** `/builder` (`src/app/(storefront)/builder/page.tsx`) and inline via the **Bike Builder** tab in `TrailAssistantWidget`.
- **Natural-Language & Progressive Configuration:** Parses discipline (`Trail`, `Enduro`, `Downhill`, `XC`), target budget (`£...`), frame size (`S`–`XL`), and suspension platform (`full-suspension`, `hardtail`, `electric`).
- **Catalogue-Grounded Slots:** Suspension Fork, Rear Shock, Wheelset, Tyres, Drivetrain/Groupset, Hydraulic Brakes, Cockpit, Pedals, and Trail Essentials — populated strictly from published Peak Bikes products.
- **Visual Summary:** Displays product images, live stock status, individual prices, running subtotal, estimated UK delivery (`£0` over £50, else `£4.99`), remaining budget, and compatibility badges.
