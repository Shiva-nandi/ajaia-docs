"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Plus,
  Upload,
  Users,
  Clock,
  Feather,
  Trash2,
  ArrowUpRight,
} from "lucide-react";

interface User {
  id: string;
  name: string;
  email: string;
  avatar_color: string;
}

interface DocItem {
  id: string;
  title: string;
  owner_id: string;
  owner_name?: string;
  role: "owner" | "editor" | "viewer";
  updated_at: string;
}

const ROLE_STYLES: Record<DocItem["role"], string> = {
  owner: "bg-[#DFC9AA] text-[#4A331C]",
  editor: "bg-[#DCE5D5] text-[#2F4F32]",
  viewer: "bg-[#E2DBD0] text-[#574C40]",
};

export default function DashboardPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [ownedDocs, setOwnedDocs] = useState<DocItem[]>([]);
  const [sharedDocs, setSharedDocs] = useState<DocItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadAll() {
    try {
      setError(null);
      const [meRes, docsRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/documents", { cache: "no-store" }),
      ]);
      const meData = await meRes.json();
      const docsData = await docsRes.json();

      setCurrentUser(meData.currentUser ?? null);
      setUsers(meData.users ?? []);
      setOwnedDocs(docsData.owned ?? []);
      setSharedDocs(docsData.shared ?? []);
    } catch {
      setError("Could not load documents. Make sure the server is running.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSwitchUser(userId: string) {
    setLoading(true);
    await fetch("/api/auth/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    await loadAll();
  }

  async function handleCreateDoc() {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Untitled Document",
          content:
            "<h2>Overview</h2><p>Use this space for your introduction, purpose, or summary.</p><h3>Notes</h3><ul><li>Your first note here.</li></ul>",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create document.");
        return;
      }
      router.push(`/docs/${data.id}`);
    } catch {
      setError("Network error while creating document.");
    } finally {
      setCreating(false);
    }
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/documents/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to import file.");
        return;
      }
      router.push(`/docs/${data.id}`);
    } catch {
      setError("Network error while importing file.");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDelete(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    if (res.ok) {
      setOwnedDocs((prev) => prev.filter((d) => d.id !== id));
    }
  }

  function formatDate(iso: string) {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  }

  return (
    <div className="min-h-screen bg-[#EDE3D2] px-4 py-6 text-[#3B2F23] sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[270px_1fr] lg:items-start">
        {/* LEFT SIDEBAR: Actions inside black-drawn blocks */}
        <aside className="space-y-4 lg:sticky lg:top-6">
          {/* Brand Block */}
          <div className="rounded-xl border-2 border-[#231C16] bg-[#F7F1E5] p-4 shadow-[4px_4px_0px_#231C16]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-[#231C16] bg-[#E9DAC3] text-[#231C16]">
                <Feather className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight text-[#231C16]">
                  Ajaia Docs
                </h1>
                <p className="text-xs text-[#7A6A58]">Coffee-house workspace</p>
              </div>
            </div>
          </div>

          {/* Quick Actions Block (New Document + Import File) */}
          <div className="rounded-xl border-2 border-[#231C16] bg-[#F7F1E5] p-4 shadow-[4px_4px_0px_#231C16]">
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#8B6B43]">
              Actions
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleCreateDoc}
                disabled={creating}
                className="flex w-full items-center justify-between rounded-lg border-2 border-[#231C16] bg-[#3B2F23] px-3.5 py-2.5 text-sm font-semibold text-[#F7F1E5] transition hover:bg-[#524131] disabled:opacity-60"
              >
                <span className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  {creating ? "Creating..." : "New Document"}
                </span>
                <ArrowUpRight className="h-4 w-4 opacity-70" />
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.docx"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={importing}
                className="flex w-full items-center justify-between rounded-lg border-2 border-[#231C16] bg-[#E9DAC3] px-3.5 py-2.5 text-sm font-semibold text-[#231C16] transition hover:bg-[#E1CEA9] disabled:opacity-60"
              >
                <span className="flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  {importing ? "Importing..." : "Import File"}
                </span>
                <span className="text-[11px] font-medium text-[#6B5742]">
                  .docx / .md
                </span>
              </button>
            </div>
          </div>

          {/* Active User Switcher Block */}
          {currentUser && (
            <div className="rounded-xl border-2 border-[#231C16] bg-[#F7F1E5] p-4 shadow-[4px_4px_0px_#231C16]">
              <p className="mb-2.5 text-xs font-bold uppercase tracking-widest text-[#8B6B43]">
                Active Account
              </p>
              <div className="flex items-center gap-2.5 rounded-lg border border-[#231C16]/30 bg-[#EFE9DE] px-2.5 py-2">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: currentUser.avatar_color }}
                >
                  {currentUser.name.charAt(0)}
                </span>
                <select
                  value={currentUser.id}
                  onChange={(e) => handleSwitchUser(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-[#231C16] focus:outline-none"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-2 truncate text-xs text-[#7A6A58]">
                {currentUser.email}
              </p>
            </div>
          )}

          {/* Workspace Summary Block */}
          <div className="rounded-xl border-2 border-[#231C16] bg-[#EFE9DE] p-4 shadow-[4px_4px_0px_#231C16]">
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#8B6B43]">
              Workspace Stats
            </p>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg border border-[#231C16]/25 bg-[#F7F1E5] p-2.5">
                <p className="text-lg font-bold text-[#231C16]">
                  {ownedDocs.length}
                </p>
                <p className="text-[11px] text-[#7A6A58]">Owned</p>
              </div>
              <div className="rounded-lg border border-[#231C16]/25 bg-[#F7F1E5] p-2.5">
                <p className="text-lg font-bold text-[#231C16]">
                  {sharedDocs.length}
                </p>
                <p className="text-[11px] text-[#7A6A58]">Shared</p>
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT MAIN SHEET: Beige editorial paper with shaded heading blocks */}
        <main className="rounded-2xl border border-[#DFD3C1] bg-[#F7F1E5] px-6 py-8 shadow-sm sm:px-10 sm:py-10">
          {/* Centered Document-Style Header */}
          <header className="border-b border-[#DFD3C1] pb-6 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-[#3B2F23]">
              {currentUser
                ? `${currentUser.name.split(" ")[0]}'s Workspace`
                : "Your Workspace"}
            </h2>
            <p className="mt-1.5 text-sm text-[#7A6A58]">
              A clean, warm space for your notes, drafts, and shared documents
            </p>
          </header>

          {error && (
            <div className="mt-6 rounded-xl border border-[#C98A7E] bg-[#F5E0DC] px-4 py-3 text-sm text-[#7A2E22]">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-8 space-y-5">
              <div className="h-36 animate-pulse rounded-xl bg-[#E9DAC3]/60" />
              <div className="h-36 animate-pulse rounded-xl bg-[#EFE9DE]" />
            </div>
          ) : (
            <div className="mt-8 space-y-6">
              {/* OVERVIEW / MY DOCUMENTS — Highlighted Tan Block */}
              <section className="rounded-xl border border-[#DEC9AC] bg-[#E9DAC3] p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between border-b border-[#D5BE9E] pb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-[#7C5C38]" />
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#7C5C38]">
                      My Documents
                    </h3>
                  </div>
                  <span className="rounded-md bg-[#DFC9AA] px-2.5 py-0.5 text-xs font-semibold text-[#4A331C]">
                    {ownedDocs.length} {ownedDocs.length === 1 ? "file" : "files"}
                  </span>
                </div>

                {ownedDocs.length === 0 ? (
                  <p className="py-4 text-sm text-[#6B5742]">
                    No documents yet. Use the <strong>New Document</strong> or{" "}
                    <strong>Import File</strong> blocks on the left to start.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {ownedDocs.map((doc) => (
                      <div
                        key={doc.id}
                        onClick={() => router.push(`/docs/${doc.id}`)}
                        className="group flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-[#D8C2A3] bg-[#F7F1E5] px-4 py-3.5 transition hover:border-[#3B2F23] hover:bg-[#FBF7F0]"
                      >
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-semibold text-[#2E241B] group-hover:text-[#7C5C38]">
                            {doc.title}
                          </h4>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#7A6A58]">
                            <Clock className="h-3 w-3" />
                            Updated {formatDate(doc.updated_at)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2.5">
                          <span
                            className={`rounded-md px-2.5 py-0.5 text-xs font-semibold capitalize ${ROLE_STYLES[doc.role]}`}
                          >
                            {doc.role}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleDelete(e, doc.id)}
                            title="Delete document"
                            className="rounded-md p-1.5 text-[#8C7A66] opacity-70 transition hover:bg-[#F5E0DC] hover:text-[#8E3526] hover:opacity-100"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* SHARED WITH ME — Soft Oatmeal Block */}
              <section className="rounded-xl border border-[#DFD8CA] bg-[#EFE9DE] p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between border-b border-[#DDD5C7] pb-3">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#5D5144]" />
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#5D5144]">
                      Shared with Me
                    </h3>
                  </div>
                  <span className="rounded-md bg-[#E2DBD0] px-2.5 py-0.5 text-xs font-semibold text-[#4A3E33]">
                    {sharedDocs.length}{" "}
                    {sharedDocs.length === 1 ? "file" : "files"}
                  </span>
                </div>

                {sharedDocs.length === 0 ? (
                  <p className="py-4 text-sm text-[#7A6A58]">
                    Nothing has been shared with this account yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {sharedDocs.map((doc) => (
                      <div
                        key={doc.id}
                        onClick={() => router.push(`/docs/${doc.id}`)}
                        className="group flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-[#DDD5C7] bg-[#F7F1E5] px-4 py-3.5 transition hover:border-[#3B2F23] hover:bg-[#FBF7F0]"
                      >
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-semibold text-[#2E241B] group-hover:text-[#7C5C38]">
                            {doc.title}
                          </h4>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#7A6A58]">
                            <Clock className="h-3 w-3" />
                            Updated {formatDate(doc.updated_at)}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-md px-2.5 py-0.5 text-xs font-semibold capitalize ${ROLE_STYLES[doc.role]}`}
                        >
                          {doc.role}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* NOTES Footer Hint (matching reference aesthetic) */}
              <section className="px-1 pt-2">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8B6B43]">
                  Quick Tips
                </h3>
                <ul className="list-disc space-y-1 pl-5 text-sm text-[#5C4E40]">
                  <li>
                    Click any document to open the rich-text editor with shaded heading blocks.
                  </li>
                  <li>
                    Open an owned document to manage <strong>Share</strong> permissions or revoke access.
                  </li>
                </ul>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}