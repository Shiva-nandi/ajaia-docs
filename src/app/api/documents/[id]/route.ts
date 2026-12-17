import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDb } from "@/lib/db";
import { getCurrentUser, getDocumentAccess } from "@/lib/auth";

const PatchDocSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  content: z.string().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    const access = await getDocumentAccess(id, user.id);

    if (!access.exists) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }
    if (!access.role) {
      return NextResponse.json(
        { error: "You do not have access to this document." },
        { status: 403 }
      );
    }

    const db = await ensureDb();
    let shares: unknown[] = [];
    if (access.role === "owner") {
      const sharesRes = await db.execute({
        sql: `
          SELECT ds.user_id, ds.role, ds.shared_at, u.name, u.email, u.avatar_color
          FROM document_shares ds
          JOIN users u ON u.id = ds.user_id
          WHERE ds.document_id = ?
          ORDER BY u.name ASC
        `,
        args: [id],
      });
      shares = sharesRes.rows;
    }

    return NextResponse.json({
      document: access.document,
      role: access.role,
      shares,
    });
  } catch (error) {
    console.error("GET /api/documents/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load document." },
      { status: 500 }
    );
  }
}

export async function PATCH(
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
    if (!access.role || access.role === "viewer") {
      return NextResponse.json(
        { error: "You do not have permission to edit this document." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = PatchDocSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload." },
        { status: 400 }
      );
    }

    if (parsed.data.title !== undefined && access.role !== "owner") {
      return NextResponse.json(
        { error: "Only the document owner can rename this document." },
        { status: 403 }
      );
    }

    const nextTitle = parsed.data.title ?? access.document.title;
    let nextContent = access.document.content;
    if (parsed.data.content !== undefined) {
      const { sanitizeDocumentHtml } = await import("@/lib/importer");
      nextContent = sanitizeDocumentHtml(parsed.data.content);
    }
    const now = new Date().toISOString();

    const db = await ensureDb();
    await db.execute({
      sql: "UPDATE documents SET title = ?, content = ?, updated_at = ? WHERE id = ?",
      args: [nextTitle, nextContent, now, id],
    });

    return NextResponse.json({
      document: {
        ...access.document,
        title: nextTitle,
        content: nextContent,
        updated_at: now,
      },
    });
  } catch (error) {
    console.error("PATCH /api/documents/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to save document." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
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
        { error: "Only the document owner can delete this document." },
        { status: 403 }
      );
    }

    const db = await ensureDb();
    await db.execute({
      sql: "DELETE FROM documents WHERE id = ?",
      args: [id],
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/documents/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete document." },
      { status: 500 }
    );
  }
}