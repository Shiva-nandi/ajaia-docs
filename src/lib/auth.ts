import { cookies } from "next/headers";
import { ensureDb } from "./db";

export const SESSION_COOKIE = "ajaia_user_id";
export const DEFAULT_USER_ID = "user_alice";

export type AccessRole = "owner" | "editor" | "viewer";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  avatar_color: string;
}

export interface DocumentRecord {
  id: string;
  title: string;
  content: string;
  owner_id: string;
  owner_name: string;
  owner_email: string;
  created_at: string;
  updated_at: string;
}

function toUserRecord(row: Record<string, unknown>): UserRecord {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    avatar_color: String(row.avatar_color),
  };
}

export async function getAllUsers(): Promise<UserRecord[]> {
  const db = await ensureDb();
  const res = await db.execute(
    "SELECT id, name, email, avatar_color FROM users ORDER BY name ASC"
  );
  return res.rows.map((r) => toUserRecord(r as Record<string, unknown>));
}

export async function getCurrentUser(): Promise<UserRecord> {
  const db = await ensureDb();
  const cookieStore = await cookies();
  const requestedId = cookieStore.get(SESSION_COOKIE)?.value || DEFAULT_USER_ID;

  const res = await db.execute({
    sql: "SELECT id, name, email, avatar_color FROM users WHERE id = ?",
    args: [requestedId],
  });

  if (res.rows.length > 0) {
    return toUserRecord(res.rows[0] as Record<string, unknown>);
  }

  const fallback = await db.execute({
    sql: "SELECT id, name, email, avatar_color FROM users WHERE id = ?",
    args: [DEFAULT_USER_ID],
  });
  return toUserRecord(fallback.rows[0] as Record<string, unknown>);
}

export async function getDocumentAccess(
  documentId: string,
  userId: string
): Promise<
  | { exists: false; role: null; document: null }
  | { exists: true; role: AccessRole | null; document: DocumentRecord }
> {
  const db = await ensureDb();
  const docRes = await db.execute({
    sql: `
      SELECT d.id, d.title, d.content, d.owner_id, d.created_at, d.updated_at,
             u.name AS owner_name, u.email AS owner_email
      FROM documents d
      JOIN users u ON u.id = d.owner_id
      WHERE d.id = ?
    `,
    args: [documentId],
  });

  if (docRes.rows.length === 0) {
    return { exists: false, role: null, document: null };
  }

  const row = docRes.rows[0] as Record<string, unknown>;
  const document: DocumentRecord = {
    id: String(row.id),
    title: String(row.title),
    content: String(row.content),
    owner_id: String(row.owner_id),
    owner_name: String(row.owner_name),
    owner_email: String(row.owner_email),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };

  if (document.owner_id === userId) {
    return { exists: true, role: "owner", document };
  }

  const shareRes = await db.execute({
    sql: "SELECT role FROM document_shares WHERE document_id = ? AND user_id = ?",
    args: [documentId, userId],
  });

  const role =
    shareRes.rows.length > 0
      ? (String(shareRes.rows[0].role) as AccessRole)
      : null;

  return { exists: true, role, document };
}