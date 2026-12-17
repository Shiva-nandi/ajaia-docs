import { NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getCurrentUser, getDocumentAccess } from "@/lib/auth";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; userid: string }> }
) {
  try {
    const { id, userid } = await context.params;
    const user = await getCurrentUser();
    const access = await getDocumentAccess(id, user.id);

    if (!access.exists) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }
    if (access.role !== "owner") {
      return NextResponse.json(
        { error: "Only the document owner can revoke access." },
        { status: 403 }
      );
    }

    const db = await ensureDb();
    await db.execute({
      sql: "DELETE FROM document_shares WHERE document_id = ? AND user_id = ?",
      args: [id, userid],
    });

    return NextResponse.json({ revoked: true });
  } catch (error) {
    console.error("DELETE /api/documents/[id]/shares/[userId] error:", error);
    return NextResponse.json(
      { error: "Failed to revoke access." },
      { status: 500 }
    );
  }
}