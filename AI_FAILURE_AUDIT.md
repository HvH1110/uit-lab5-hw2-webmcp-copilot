# Lab 5 Homework 2 — AI Failure Audit

## Part A — Slide-Code Review (Slides 15–16, 20, 27, 29, 31)

### HW2-A1 — Unguarded autonomous mutation in AI-generated WebMCP tool (Slide 29 #05)
- **Prompt / Context:** Generating `draftCommunityAppeal` WebMCP tool.
- **Faulty Output:** Executing `stageAppealPayload(...)` or `fetch('/api/appeals', { method: 'POST' })` directly inside `execute()` without human confirmation.
- **Root Cause:** Without `client.requestUserInteraction()`, a prompt-injected chat message could coerce a browser AI agent into submitting unauthorized appeals silently.
- **Verified Fix:** Every mutating tool calls `await client.requestUserInteraction({ type: 'confirm', reason })` and aborts immediately if confirmation is false/rejected.

### HW2-A2 — Uncleaned ghost tool registrations & missing `'modelContext' in navigator` guard
- **Prompt / Context:** Registering WebMCP tools inside React component lifecycle.
- **Faulty Output:** Calling `navigator.modelContext.registerTool(...)` directly at module scope or without cleanup return.
- **Root Cause:** Browsers without W3C WebMCP throw `TypeError: Cannot read properties of undefined`; omitting `unregisterTool()` leaks stale closures across React StrictMode remounts.
- **Verified Fix:** Guard with `'modelContext' in navigator` inside `useEffect` and invoke `unregisterTool(name)` for all 3 tools on unmount.

### HW2-A3 — Illustrative `@webmcp/runtime` import in Slide 31 snippet
- **Prompt / Context:** Inspecting Slide 31 `import { client } from '@webmcp/runtime'`.
- **Root Cause:** `@webmcp/runtime` is an illustrative slide placeholder; the W3C WebMCP standard passes `(params, client)` into `execute` (Slide 27) and exposes `navigator.modelContext`.
- **Verified Fix:** Implemented strictly typed W3C `NavigatorModelContext` & `WebMcpClient` interfaces with a browser-safe fallback adapter so both real WebMCP browsers and standard Chrome/Vitest run cleanly.

## Part B — Implementation & Verification Failures

### HW2-B1 — Clean-run audit summary
- All 5 quality gates (`tsc --noEmit`, `eslint .`, `vitest run` 8/8, `audit:deprecations`, `vite build`) passed on the first run after applying prior Lab 5/6 lessons (`@types/node`, `vite/client`, inline favicon, strict ESLint without `!` non-null assertions).
