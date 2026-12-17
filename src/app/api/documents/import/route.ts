import { NextResponse } from "next/server";
import { createId, ensureDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { parseUploadedFile } from "@/lib/importer";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No file provided. Please select a .txt, .md, or .docx file." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { title, html } = await parseUploadedFile(file.name, buffer);

    const db = await ensureDb();
    const id = createId("doc");
    const now = new Date().toISOString();

    await db.execute({
      sql: `
        INSERT INTO documents (id, title, content, owner_id, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      args: [id, title, html, user.id, now, now],
    });

    return NextResponse.json(
      { id, title, content: html, owner_id: user.id, created_at: now, updated_at: now },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to import file.";
    const isClientError =
      message.includes("Unsupported") ||
      message.includes("5 MB") ||
      message.includes("empty");
    return NextResponse.json(
      { error: message },
      { status: isClientError ? 400 : 500 }
    );
  }
}