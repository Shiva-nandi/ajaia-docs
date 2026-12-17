import mammoth from "mammoth";
import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_EXTENSIONS = [".txt", ".md", ".docx"] as const;

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "h1",
    "h2",
    "h3",
    "p",
    "br",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "ul",
    "ol",
    "li",
    "blockquote",
    "code",
    "pre",
  ],
  allowedAttributes: {},
};

export function sanitizeDocumentHtml(rawHtml: string): string {
  return sanitizeHtml(rawHtml, SANITIZE_OPTIONS).trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function txtToHtml(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "<p></p>";
  return normalized
    .split(/\n{2,}/)
    .map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br />")}</p>`)
    .join("");
}

export function deriveTitleFromFilename(filename: string): string {
  const base = filename
    .replace(/\.[^/.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  return base.slice(0, 120) || "Imported Document";
}

export async function parseUploadedFile(
  filename: string,
  buffer: Buffer
): Promise<{ title: string; html: string }> {
  if (buffer.byteLength === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("File exceeds the 5 MB size limit.");
  }

  const lower = filename.toLowerCase();
  const ext = ALLOWED_EXTENSIONS.find((e) => lower.endsWith(e));
  if (!ext) {
    throw new Error(
      "Unsupported file type. Please upload a .txt, .md, or .docx file."
    );
  }

  let rawHtml = "";
  if (ext === ".txt") {
    rawHtml = txtToHtml(buffer.toString("utf-8"));
  } else if (ext === ".md") {
    rawHtml = marked.parse(buffer.toString("utf-8"), {
      async: false,
    }) as string;
  } else if (ext === ".docx") {
    const result = await mammoth.convertToHtml({ buffer });
    rawHtml = result.value || "<p></p>";
  }

  return {
    title: deriveTitleFromFilename(filename),
    html: sanitizeDocumentHtml(rawHtml) || "<p></p>",
  };
}