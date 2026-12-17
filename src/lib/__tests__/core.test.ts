import { describe, it, expect, beforeEach } from "vitest";
import { createClient } from "@libsql/client";
import { setDbClientForTests, ensureDb } from "../db";
import { getDocumentAccess } from "../auth";
import { parseUploadedFile, sanitizeDocumentHtml } from "../importer";

describe("Ajaia Docs Core Logic", () => {
  beforeEach(async () => {
    const memDb = createClient({ url: ":memory:" });
    setDbClientForTests(memDb);
    await ensureDb();
  });

  it("enforces owner, editor, viewer, and unshared access roles", async () => {
    const aliceAccess = await getDocumentAccess("doc_welcome", "user_alice");
    const bobAccess = await getDocumentAccess("doc_welcome", "user_bob");
    const charlieAccess = await getDocumentAccess("doc_welcome", "user_charlie");

    expect(aliceAccess.exists).toBe(true);
    expect(aliceAccess.role).toBe("owner");
    expect(bobAccess.role).toBe("editor");
    expect(charlieAccess.role).toBeNull();

    const aliceNotes = await getDocumentAccess("doc_eng_notes", "user_alice");
    expect(aliceNotes.role).toBe("viewer");
  });

  it("returns exists: false for missing documents", async () => {
    const missing = await getDocumentAccess("doc_does_not_exist", "user_alice");
    expect(missing.exists).toBe(false);
    expect(missing.role).toBeNull();
  });

  it("strips unsafe HTML/script tags (XSS protection)", () => {
    const dirty =
      '<h1>Title</h1><script>alert("xss")</script><p onclick="evil()">Hello <strong>World</strong></p>';
    const clean = sanitizeDocumentHtml(dirty);

    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onclick");
    expect(clean).toContain("<h1>Title</h1>");
    expect(clean).toContain("<strong>World</strong>");
  });

  it("parses .txt and .md uploads and rejects unsupported types", async () => {
    const mdResult = await parseUploadedFile(
      "launch-notes.md",
      Buffer.from("# Heading\n\n- Item one\n- Item two")
    );
    expect(mdResult.title).toBe("launch notes");
    expect(mdResult.html).toContain("<h1>Heading</h1>");
    expect(mdResult.html).toContain("<li>Item one</li>");

    const txtResult = await parseUploadedFile(
      "meeting_summary.txt",
      Buffer.from("Line one\nLine two\n\nParagraph two")
    );
    expect(txtResult.title).toBe("meeting summary");
    expect(txtResult.html).toContain("<p>Line one<br />Line two</p>");
    expect(txtResult.html).toContain("<p>Paragraph two</p>");

    await expect(
      parseUploadedFile("malware.exe", Buffer.from("nope"))
    ).rejects.toThrow("Unsupported file type");
  });
});