import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDb } from "@/lib/db";
import { getCurrentUser, getDocumentAccess } from "@/lib/auth";

const ShareSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(["editor", "viewer"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    const access = await getDocumentAccess(id, user.id);

    if (!access.exists) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }
    if (access.role !== "owner") {
      return NextResponse.json(
        { error: "Only the document owner can manage sharing." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = ShareSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email and role." },
        { status: 400 }
      );
    }

    const db = await ensureDb();
    const targetRes = await db.execute({
      sql: "SELECT id, name, email, avatar_color FROM users WHERE LOWER(email) = LOWER(?)",
      args: [parsed.data.email],
    });

    if (targetRes.rows.length === 0) {
      return NextResponse.json(
        { error: "No user found with that email address." },
        { status: 404 }
      );
    }

    const target = targetRes.rows[0];
    if (target.id === user.id) {
      return NextResponse.json(
        { error: "You already own this document." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    await db.execute({
      sql: `
        INSERT INTO document_shares (document_id, user_id, role, shared_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(document_id, user_id) DO UPDATE SET role = excluded.role, shared_at = excluded.shared_at
      `,
      args: [id, String(target.id), parsed.data.role, now],
    });

    return NextResponse.json({
      share: {
        user_id: target.id,
        name: target.name,
        email: target.email,
        avatar_color: target.avatar_color,
        role: parsed.data.role,
        shared_at: now,
      },
    });
  } catch (error) {
    console.error("POST /api/documents/[id]/shares error:", error);
    return NextResponse.json(
      { error: "Failed to share document." },
      { status: 500 }
    );
  }
}