# PEAK AI REMEDIATION REGISTER — CD-009

| ID | Severity | Description | Status | Owner | Target Milestone |
|---|---|---|---|---|---|
| SEC-01 | HIGH | SSRF hardening (`169.254.*`, CGNAT, IPv6 link-local/ULA, userinfo, `redirect: 'error'`, 256 KB response cap) | **RESOLVED** | Engineering | CD-009 |
| SEC-02 | MEDIUM | Keyed HMAC-SHA256 for daily `session_hash` telemetry | **RESOLVED** | Engineering | CD-009 |
| SEC-03 | MEDIUM | Automated `retentionDays` purge in cron orchestrator | **RESOLVED** | Engineering | CD-009 |
| SEC-04 | LOW | Delimiter spoofing & cross-user data fishing patterns | **RESOLVED** | Engineering | CD-009 |
| OPS-01 | MEDIUM | External search/LLM API keys & DPAs not yet provisioned | **OPEN (BLOCKED)** | DPO / Project Owner | Pre-Production |
