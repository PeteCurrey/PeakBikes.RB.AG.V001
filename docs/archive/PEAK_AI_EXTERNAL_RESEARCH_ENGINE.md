# PEAK AI EXTERNAL RESEARCH ENGINE

## 1. Architecture (`src/lib/chatbot/research.ts`)
External research is invoked only when a customer asks for independent reviews, external comparisons, or reliability assessments that cannot be answered from Peak Bikes' internal catalogue.

## 2. Security & Domain Controls
- **No Arbitrary URL Fetching:** Only controlled search APIs (`TAVILY_API_KEY` or `SERPER_API_KEY`, server-side env vars) are supported.
- **Domain Allowlist:** Configurable in Admin Store Settings (`approvedResearchDomains`). Defaults to:
  - Manufacturers: `specialized.com`, `trekbikes.com`, `giant-bicycles.com`, `santacruzbicycles.com`
  - Component Makers: `bike.shimano.com`, `sram.com`, `ridefox.com`, `rockshox.com`
  - Independent Cycling Press: `bikeradar.com`, `pinkbike.com`, `mbr.co.uk`, `cyclingweekly.com`
  - Community Discussions: `singletrackworld.com` (explicitly labelled as user opinion)
- **URL Validation (`isApprovedResearchDomain`):** Enforces `https://` only, rejects private/loopback IP ranges (`127.0.0.1`, `10.*`, `192.168.*`, `172.16-31.*`, `localhost`, `[::1]`), and checks domain suffix.
- **Timeouts & Caching:** 5-second `AbortController` timeout per external request; 1-hour in-memory and Supabase `ai_research_cache` caching.
- **Honest Degradation:** If no search provider API key is configured, the engine explicitly discloses that live external research is unavailable and never fabricates reviews or URLs.
