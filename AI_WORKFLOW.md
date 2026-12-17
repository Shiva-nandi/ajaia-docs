# AI Workflow Notes

## How AI Was Used
- **Scaffolding & boilerplate:** Generated initial Next.js App Router structure, libSQL schema setup, REST route handlers, and TipTap editor wiring.
- **Test authoring:** Drafted isolated in-memory Vitest test cases covering RBAC roles, XSS stripping, and file parsing.
- **Iterative debugging:** Used terminal error logs to quickly identify empty/unsaved dynamic route files (`405 Method Not Allowed`) and fix Next.js bundling configuration (`serverExternalPackages`).

## Human Judgment & Product Decisions
- **Scope prioritization:** Focused on core document editing, reliable persistence, safe imports, and server-side permissions rather than real-time CRDT cursors or full OAuth.
- **UX refinement:** Added an email autocomplete dropdown inside `ShareModal.tsx` after testing revealed users had to type full demo email addresses manually.
- **Verification:** Manually tested Owner/Editor/Viewer flows in the browser and verified core logic with `npm test` (4/4 passing).