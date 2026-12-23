# PEAK AI EXTERNAL PROVIDER READINESS — CD-009

> **Status:** External AI/search providers remain **DISABLED** in staging (`TAVILY_API_KEY`, `SERPER_API_KEY`, `OPENAI_API_KEY` are unset).

| Provider | Purpose | Data Transmitted | PII Sent? | Auth & Safeguards | Readiness Status |
|---|---|---|---|---|---|
| **Tavily** | Approved cycling-domain web search | Sanitized product/topic query (`<=180` chars) + `include_domains` | **No** | Server-side `TAVILY_API_KEY`, 5s timeout, `redirect: 'error'`, 256 KB cap | **BLOCKED** — awaiting API key & DPA sign-off |
| **Serper** | Fallback Google Search with `site:` filter | Sanitized query + top approved domains | **No** | Server-side `SERPER_API_KEY`, 5s timeout, `redirect: 'error'`, 256 KB cap | **BLOCKED** — awaiting API key & DPA sign-off |
| **OpenAI** | Optional natural-language reply polish | System prompt + verified catalogue/citation facts + sanitized question | **No** | Server-side `OPENAI_API_KEY`, 7s timeout, zero conversation history retention recommended | **BLOCKED** — awaiting API key & DPA/SCC sign-off |
