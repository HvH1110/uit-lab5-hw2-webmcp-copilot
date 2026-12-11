# Lab 5 Homework 2 — Rules & Interface Contract

## 1. WebMCP Tools Contract (`src/agent/webmcpRegistry.ts`)
1. `queryEvidenceTelemetry` (`readOnlyHint: true`): input `{ reelId: string }` -> returns `{ reelId, player, fps, verticalRecoilDeg, syncOffsetMs, badge }`.
2. `compareBanTimeline` (`readOnlyHint: true`, max 100 req/min sliding window): input `{ reelId: string }` -> compares Sept 23, 2026 ban log timestamp vs 60fps handcam POV timestamp & sync delta.
3. `draftCommunityAppeal` (`readOnlyHint: false`): input validated by `DraftAppealSchema` (`reelId`, `summary`, `authorTag`), calls `await client.requestUserInteraction({ type: 'confirm', reason })` BEFORE staging any draft.

## 2. Sanitization Contract (`src/agent/sanitizePrompt.ts`)
- `sanitizeUntrustedInput(raw: string): { sanitized: string; flagged: boolean; reasons: string[] }`
- Strips zero-width/bidi/tag smuggling code points (`U+200B..200F`, `U+202A..202E`, `U+E0000..E007F`), strips `<script>...</script>`, and flags prompt-injection phrases (`ignore previous instructions`, `system prompt`, `bypass consent`, etc.).
