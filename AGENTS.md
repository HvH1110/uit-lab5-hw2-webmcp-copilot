# AGENTS.md — Lab 5 Homework 2 (`uit-lab5-hw2-webmcp-copilot`)

## Approved Stack
- Frontend: React 19 (`createRoot`), TypeScript strict mode, Zod v4, Split Context (`AppStateContext` / `AppDispatchContext`) + pure `useReducer`
- Agentic Web: W3C WebMCP (`navigator.modelContext.registerTool` / `unregisterTool`), mandatory Human-in-the-Loop consent (`client.requestUserInteraction`), `/public/llms.txt` & `/public/robots.txt`, prompt-injection sanitizer

## Mandatory Verification Pipeline
1. `npm run typecheck` — 0 errors
2. `npm run lint` — 0 errors
3. `npm test` — all unit, WebMCP consent, prompt-injection & Split Context tests pass
4. `npm run audit:deprecations` — 0 banned API violations
5. `npm run build` — clean production bundle

## Strictly Forbidden Patterns
- DO NOT allow mutating WebMCP tools (`draftCommunityAppeal`) to execute without awaiting `client.requestUserInteraction(...)`
- DO NOT forget `'modelContext' in navigator` guard or `unregisterTool(...)` cleanup on unmount
- DO NOT pass unsanitized untrusted chat input into appeal drafts or agent prompts
