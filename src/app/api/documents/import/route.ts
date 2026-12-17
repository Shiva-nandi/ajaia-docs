import { NextResponse } from "next/server";
import { createId, ensureDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";
const MAX_UPLOAD_BYTES = 4.5 * 1024 * 1024; // Stay under Vercel's 4.5 MB body limit

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function titleFromFilename(filename: string): string {
  return (
    filename
      .replace(/\.[^/.]+$/, "")
      .replace(/[-_]+/g, " ")
      .trim()
      .slice(0, 120) || "Imported Document"
  );
}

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

    if (file.size === 0) {
      return NextResponse.json({ error: "File is empty." }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 4.5 MB upload limit on Vercel." },
        { status: 400 }
      );
    }

    const lowerName = file.name.toLowerCase();
    const title = titleFromFilename(file.name);
    let html = "<p></p>";

    if (lowerName.endsWith(".txt")) {
      const text = await file.text();
      const paragraphs = text
        .split(/\r?\n\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean);
      html =
        paragraphs.length > 0
          ? paragraphs
              .map((p) => `<p>${escapeHtml(p).replace(/\r?\n/g, "<br />")}</p>`)
              .join("")
          : "<p></p>";
    } else if (lowerName.endsWith(".md")) {
      const text = await file.text();
      const { marked } = await import("marked");
      const parsed = await marked.parse(text);
      html = typeof parsed === "string" ? parsed : "<p></p>";
    } else if (lowerName.endsWith(".docx")) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const mammoth = await import("mammoth");
      const result = await mammoth.default.convertToHtml({ buffer });
      html = result.value || "<p></p>";
    } else {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload .txt, .md, or .docx." },
        { status: 400 }
      );
    }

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
    console.error("POST /api/documents/import error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to import file.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}