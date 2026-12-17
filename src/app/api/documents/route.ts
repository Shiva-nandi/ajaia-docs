import { NextResponse } from "next/server";
import { z } from "zod";
import { createId, ensureDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const CreateDocSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    const db = await ensureDb();

    const ownedRes = await db.execute({
      sql: `
        SELECT d.id, d.title, d.owner_id, d.created_at, d.updated_at,
               u.name AS owner_name, u.email AS owner_email,
               (SELECT COUNT(*) FROM document_shares ds WHERE ds.document_id = d.id) AS share_count
        FROM documents d
        JOIN users u ON u.id = d.owner_id
        WHERE d.owner_id = ?
        ORDER BY d.updated_at DESC
      `,
      args: [user.id],
    });

    const sharedRes = await db.execute({
      sql: `
        SELECT d.id, d.title, d.owner_id, d.created_at, d.updated_at,
               u.name AS owner_name, u.email AS owner_email,
               ds.role AS access_role, ds.shared_at
        FROM document_shares ds
        JOIN documents d ON d.id = ds.document_id
        JOIN users u ON u.id = d.owner_id
        WHERE ds.user_id = ?
        ORDER BY d.updated_at DESC
      `,
      args: [user.id],
    });

    return NextResponse.json({
      owned: ownedRes.rows,
      shared: sharedRes.rows,
    });
  } catch (error) {
    console.error("GET /api/documents error:", error);
    return NextResponse.json(
      { error: "Failed to load documents." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    const db = await ensureDb();

    const rawBody = await request.json().catch(() => ({}));
    const parsed = CreateDocSchema.safeParse(rawBody);
    const title = parsed.success && parsed.data.title
      ? parsed.data.title
      : "Untitled Document";

    const id = createId("doc");
    const now = new Date().toISOString();

    await db.execute({
      sql: `
        INSERT INTO documents (id, title, content, owner_id, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      args: [id, title, "<p></p>", user.id, now, now],
    });

    return NextResponse.json(
      { id, title, content: "<p></p>", owner_id: user.id, created_at: now, updated_at: now },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/documents error:", error);
    return NextResponse.json(
      { error: "Failed to create document." },
      { status: 500 }
    );
  }
}