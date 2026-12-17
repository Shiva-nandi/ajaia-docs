import { createClient, type Client } from "@libsql/client";
import crypto from "crypto";

let client: Client | null = null;
let initPromise: Promise<void> | null = null;

export function getDbClient(): Client {
  if (!client) {
    client = createClient({
      url: process.env.TURSO_DATABASE_URL || "file:./ajaia.db",
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
  }
  return client;
}

/** Used by automated tests to inject an isolated in-memory database */
export function setDbClientForTests(testClient: Client) {
  client = testClient;
  initPromise = null;
}

export async function ensureDb(): Promise<Client> {
  const db = getDbClient();
  if (!initPromise) {
    initPromise = initializeSchemaAndSeed(db);
  }
  await initPromise;
  return db;
}

async function initializeSchemaAndSeed(db: Client) {
  await db.executeMultiple(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      avatar_color TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      owner_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS document_shares (
      document_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('editor', 'viewer')),
      shared_at TEXT NOT NULL,
      PRIMARY KEY (document_id, user_id),
      FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents(owner_id);
    CREATE INDEX IF NOT EXISTS idx_shares_user ON document_shares(user_id);
  `);

  const existingUsers = await db.execute("SELECT COUNT(*) as count FROM users");
  if (Number(existingUsers.rows[0].count) > 0) return;

  const now = new Date().toISOString();

  await db.batch(
    [
      {
        sql: "INSERT INTO users (id, name, email, avatar_color) VALUES (?, ?, ?, ?)",
        args: ["user_alice", "Alice Rivera", "alice@ajaia.demo", "#2563eb"],
      },
      {
        sql: "INSERT INTO users (id, name, email, avatar_color) VALUES (?, ?, ?, ?)",
        args: ["user_bob", "Bob Chen", "bob@ajaia.demo", "#059669"],
      },
      {
        sql: "INSERT INTO users (id, name, email, avatar_color) VALUES (?, ?, ?, ?)",
        args: ["user_charlie", "Charlie Patel", "charlie@ajaia.demo", "#7c3aed"],
      },
      {
        sql: "INSERT INTO documents (id, title, content, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        args: [
          "doc_welcome",
          "Q4 Product Launch Brief",
          "<h1>Q4 Product Launch Brief</h1><p>Welcome to <strong>Ajaia Docs</strong>. Use the formatting toolbar above to edit text, or switch users in the top right to test sharing permissions.</p><h2>Key Priorities</h2><ul><li>Ship core document editing &amp; persistence</li><li>Import existing <em>.txt, .md, and .docx</em> drafts</li><li>Enforce <u>Owner, Editor, and Viewer</u> access controls</li></ul>",
          "user_alice",
          now,
          now,
        ],
      },
      {
        sql: "INSERT INTO documents (id, title, content, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        args: [
          "doc_eng_notes",
          "Engineering Architecture Notes",
          "<h1>Engineering Architecture Notes</h1><p>This document is owned by <strong>Bob Chen</strong> and shared with Alice in <em>read-only Viewer</em> mode.</p><ol><li>Local SQLite via libSQL for zero-config onboarding</li><li>HTML sanitization on save and file import</li><li>Automated Vitest coverage on authorization rules</li></ol>",
          "user_bob",
          now,
          now,
        ],
      },
      {
        sql: "INSERT INTO document_shares (document_id, user_id, role, shared_at) VALUES (?, ?, ?, ?)",
        args: ["doc_welcome", "user_bob", "editor", now],
      },
      {
        sql: "INSERT INTO document_shares (document_id, user_id, role, shared_at) VALUES (?, ?, ?, ?)",
        args: ["doc_eng_notes", "user_alice", "viewer", now],
      },
    ],
    "write"
  );
}

export function createId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}