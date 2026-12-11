# Lab 5 Homework 2 — Task Decomposition (Agentic WebMCP Evidence & Chat Copilot)

**Source:** `Lab 5/Lab 5 Web.pdf`, Slides 15–16, 20, 26–29, 31

## 1. Task Analysis
| Requirement | Source | Implementation | Verified By |
|---|---|---|---|
| 3 Typed WebMCP tools on `navigator.modelContext` | Slides 15, 20, 31 | `registerWebMcpTools`: `queryEvidenceTelemetry` (`readOnlyHint: true`), `compareBanTimeline` (`readOnlyHint: true`, 100 req/min rate limiter), `draftCommunityAppeal` (`readOnlyHint: false`, Zod `inputSchema`) | Unit & lifecycle tests |
| Lifecycle & fallback guard | Slides 15, 20 | `useWebMcpToolkit` checks `'modelContext' in navigator`, registers in `useEffect`, calls `unregisterTool(...)` for all 3 tools on unmount | Hook mount/unmount & no-modelContext tests |
| Mandatory HITL consent gate | Slides 3, 16, 20, 31 | `draftCommunityAppeal` awaits `client.requestUserInteraction({ reason })`; denied/falsy confirmation throws and stages zero mutations | Consent approve + deny tests |
| `/public/llms.txt` & `/public/robots.txt` | Slides 16, 20, 31 | Machine-readable endpoint directory & safety policies in `public/llms.txt`; crawler directives in `public/robots.txt` | File presence & contract tests |
| Prompt-injection defense & sanitization | Slides 16, 20 | `sanitizeUntrustedInput()` strips hidden Unicode smuggling chars, HTML `<script>` tags, and blocks instruction-override patterns | Security sanitizer tests |
| Dual-interface React 19 UI | Slides 7, 20 | Split Context (`AppStateContext` / `AppDispatchContext`) + pure `useReducer`, interactive Evidence Copilot + Appeal Staging + Live Consent Modal | Component & Chrome Playwright tests |
