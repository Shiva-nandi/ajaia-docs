# Architecture Overview

## Stack & Data Flow
- **Frontend:** Next.js App Router (`src/app/page.tsx`, `src/app/docs/[id]/page.tsx`) with client components for the TipTap rich-text editor (`RichTextEditor.tsx`) and sharing UI (`ShareModal.tsx`).
- **Backend:** Next.js Route Handlers (`src/app/api/**`) validated with `zod` and backed by `@libsql/client`.
- **Database:** Local SQLite (`file:./ajaia.db`) in development; seamless switch to **Turso** (hosted libSQL) via `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in production.

## Data Model
- `users (id, name, email, avatar_color)` — seeded demo accounts for instant testing.
- `documents (id, title, content, owner_id, created_at, updated_at)` — stores sanitized HTML content.
- `document_shares (document_id, user_id, role, shared_at)` — composite primary key enforcing `editor` or `viewer` access per user per document.

## Key Security & Trade-off Decisions
- **Server-side RBAC:** Every `GET`, `PATCH`, `DELETE`, and share mutation checks `getDocumentAccess()` against the HTTP-only `ajaia_user_id` cookie—never trusting client-side state.
- **Sanitization on write & import:** Both uploaded files (`.txt`, `.md`, `.docx`) and editor `PATCH` payloads pass through `sanitize-html` with an explicit tag allowlist and zero allowed attributes.
- **Trade-off — seeded auth vs. OAuth:** Used a seeded user switcher with HTTP-only cookies to prioritize demonstrating end-to-end sharing, editing, and access control within the assignment timeframe.