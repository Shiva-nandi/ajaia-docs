# Ajaia Docs

A lightweight, Google Docs-inspired collaborative document editor built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **TipTap**, and **libSQL/SQLite** (Turso-ready for production).

## Features
- **Rich-text editing:** Bold, italic, underline, headings (H1–H3), bulleted/numbered lists, undo/redo via TipTap.
- **Autosave & persistence:** Debounced autosave + manual Save button backed by SQLite/libSQL.
- **Document import:** Upload `.txt`, `.md`, or `.docx` files (up to 5 MB) with server-side HTML sanitization to prevent XSS.
- **Role-based sharing:** Owner, Editor, and Viewer permissions enforced server-side with HTTP-only session cookies.
- **Seeded user switcher:** Instantly switch between demo accounts (`alice@ajaia.demo`, `bob@ajaia.demo`, `charlie@ajaia.demo`) with one-click email autocomplete in the Share modal.

## Local Setup

```bash
npm install
npm run dev