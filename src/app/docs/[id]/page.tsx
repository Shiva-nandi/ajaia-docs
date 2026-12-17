"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  Share2,
  Trash2,
  Lock,
  CheckCircle2,
  Clock,
  Users,
  ShieldAlert,
} from "lucide-react";
import RichTextEditor from "@/components/RichTextEditor";
import ShareModal, { ShareEntry } from "@/components/ShareModal";

interface User {
  id: string;
  name: string;
  email: string;
  avatar_color: string;
}

type Role = "owner" | "editor" | "viewer";

const ROLE_STYLES: Record<Role, string> = {
  owner: "bg-[#DFC9AA] text-[#4A331C]",
  editor: "bg-[#DCE5D5] text-[#2F4F32]",
  viewer: "bg-[#E2DBD0] text-[#574C40]",
};

export default function DocumentEditorPage() {
  const params = useParams<{ id: string }>();
  const docId = params?.id;
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [role, setRole] = useState<Role>("viewer");
  const [shares, setShares] = useState<ShareEntry[]>([]);
  const [updatedAt, setUpdatedAt] = useState<string>("");

  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<
    "saved" | "unsaved" | "saving" | "error"
  >("saved");
  const [showShareModal, setShowShareModal] = useState(false);
  const [editorResetKey, setEditorResetKey] = useState(0);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestTitleRef = useRef(title);
  const latestContentRef = useRef(content);
  const isEditable = role === "owner" || role === "editor";

  latestTitleRef.current = title;
  latestContentRef.current = content;

  const loadDocument = useCallback(async () => {
    if (!docId) return;
    setLoading(true);
    setAccessError(null);
    try {
      const [meRes, docRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch(`/api/documents/${docId}`, { cache: "no-store" }),
      ]);

      if (meRes.ok) {
        const meData = await meRes.json();
        setCurrentUser(meData.currentUser ?? null);
        setUsers(meData.users ?? []);
      }

      const docData = await docRes.json();
      if (!docRes.ok) {
        setAccessError(
          docData.error ||
            (docRes.status === 403
              ? "You do not have permission to view this document."
              : "Document not found.")
        );
        return;
      }

      const doc = docData.document ?? docData;
      setTitle(doc.title ?? "Untitled Document");
      setContent(doc.content ?? "<p></p>");
      setRole((docData.role ?? doc.role ?? "viewer") as Role);
      setShares(docData.shares ?? doc.shares ?? []);
      setUpdatedAt(doc.updated_at ?? "");
      setSaveState("saved");
      setEditorResetKey((k) => k + 1);
    } catch {
      setAccessError("Could not load document. Make sure the server is running.");
    } finally {
      setLoading(false);
    }
  }, [docId]);

  useEffect(() => {
    loadDocument();
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [loadDocument]);

  const persistChanges = useCallback(
    async (nextTitle: string, nextContent: string) => {
      if (!docId || !isEditable) return;
      setSaveState("saving");
      try {
        const res = await fetch(`/api/documents/${docId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: nextTitle.trim() || "Untitled Document",
            content: nextContent,
          }),
        });
        if (!res.ok) {
          setSaveState("error");
          return;
        }
        const data = await res.json();
        const updated = data.document ?? data;
        if (updated?.updated_at) setUpdatedAt(updated.updated_at);
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    },
    [docId, isEditable]
  );

  function scheduleAutosave(nextTitle: string, nextContent: string) {
    if (!isEditable) return;
    setSaveState("unsaved");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      persistChanges(nextTitle, nextContent);
    }, 900);
  }

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    scheduleAutosave(nextTitle, latestContentRef.current);
  }

  function handleContentChange(nextHtml: string) {
    setContent(nextHtml);
    scheduleAutosave(latestTitleRef.current, nextHtml);
  }

  async function handleManualSave() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    await persistChanges(latestTitleRef.current, latestContentRef.current);
  }

  async function handleSwitchUser(userId: string) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    await fetch("/api/auth/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    await loadDocument();
  }

  async function handleDelete() {
    if (!docId || role !== "owner") return;
    const res = await fetch(`/api/documents/${docId}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/");
    }
  }

  function formatTime(iso: string) {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleTimeString([], {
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
        {/* LEFT SIDEBAR: Navigation, Actions & Account inside black-drawn blocks */}
        <aside className="space-y-4 lg:sticky lg:top-6">
          {/* Navigation & Role Block */}
          <div className="rounded-xl border-2 border-[#231C16] bg-[#F7F1E5] p-4 shadow-[4px_4px_0px_#231C16]">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#231C16] transition hover:text-[#8B6B43]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Workspace
            </Link>

            {!loading && !accessError && (
              <div className="mt-3 flex items-center justify-between border-t border-[#DFD3C1] pt-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#8B6B43]">
                  Your Access
                </span>
                <span
                  className={`rounded-md px-2.5 py-0.5 text-xs font-semibold capitalize ${ROLE_STYLES[role]}`}
                >
                  {role}
                </span>
              </div>
            )}
          </div>

          {/* Document Actions Block */}
          {!loading && !accessError && (
            <div className="rounded-xl border-2 border-[#231C16] bg-[#F7F1E5] p-4 shadow-[4px_4px_0px_#231C16]">
              <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#8B6B43]">
                Document
              </p>

              <div className="space-y-2.5">
                {isEditable ? (
                  <button
                    type="button"
                    onClick={handleManualSave}
                    disabled={saveState === "saving"}
                    className="flex w-full items-center justify-between rounded-lg border-2 border-[#231C16] bg-[#3B2F23] px-3.5 py-2.5 text-sm font-semibold text-[#F7F1E5] transition hover:bg-[#524131] disabled:opacity-60"
                  >
                    <span className="flex items-center gap-2">
                      <Save className="h-4 w-4" />
                      {saveState === "saving" ? "Saving..." : "Save Now"}
                    </span>
                    <span className="text-[11px] font-medium opacity-80">
                      {saveState === "saved"
                        ? "Saved"
                        : saveState === "unsaved"
                          ? "Edited"
                          : saveState === "error"
                            ? "Retry"
                            : "..."}
                    </span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-[#231C16]/30 bg-[#EFE9DE] px-3 py-2.5 text-xs font-medium text-[#5C4E40]">
                    <Lock className="h-4 w-4 shrink-0 text-[#8B6B43]" />
                    Read-only view
                  </div>
                )}

                {role === "owner" && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowShareModal(true)}
                      className="flex w-full items-center justify-between rounded-lg border-2 border-[#231C16] bg-[#E9DAC3] px-3.5 py-2.5 text-sm font-semibold text-[#231C16] transition hover:bg-[#DFC9AA]"
                    >
                      <span className="flex items-center gap-2">
                        <Share2 className="h-4 w-4" />
                        Share
                      </span>
                      <span className="rounded bg-[#F7F1E5] px-1.5 py-0.5 text-[11px] font-bold">
                        {shares.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDelete}
                      className="flex w-full items-center gap-2 rounded-lg border border-[#C98A7E] bg-[#F5E0DC] px-3.5 py-2 text-xs font-semibold text-[#7A2E22] transition hover:bg-[#EED0CA]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Document
                    </button>
                  </>
                )}
              </div>

              {updatedAt && (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-[#7A6A58]">
                  {saveState === "saved" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#3F6B46]" />
                  ) : (
                    <Clock className="h-3.5 w-3.5 text-[#8B6B43]" />
                  )}
                  Last saved {formatTime(updatedAt)}
                </p>
              )}
            </div>
          )}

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

          {/* Collaborators Summary Block */}
          {!loading && !accessError && shares.length > 0 && (
            <div className="rounded-xl border-2 border-[#231C16] bg-[#EFE9DE] p-4 shadow-[4px_4px_0px_#231C16]">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#8B6B43]">
                <Users className="h-3.5 w-3.5" />
                Shared With
              </p>
              <ul className="space-y-2">
                {shares.map((s) => (
                  <li
                    key={s.user_id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate font-medium text-[#2E241B]">
                      {s.name}
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold capitalize ${ROLE_STYLES[s.role]}`}
                    >
                      {s.role}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        {/* RIGHT MAIN SHEET: Centered title + Beige Paper Editor */}
        <main className="rounded-2xl border border-[#DFD3C1] bg-[#F7F1E5] shadow-sm">
          {loading ? (
            <div className="space-y-4 p-10">
              <div className="mx-auto h-9 w-2/3 animate-pulse rounded-lg bg-[#E9DAC3]/70" />
              <div className="h-64 animate-pulse rounded-xl bg-[#EFE9DE]" />
            </div>
          ) : accessError ? (
            <div className="p-12 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#231C16] bg-[#F5E0DC] text-[#7A2E22]">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-[#231C16]">
                Access Unavailable
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#6B5742]">
                {accessError}
              </p>
              <Link
                href="/"
                className="mt-6 inline-flex items-center gap-2 rounded-lg border-2 border-[#231C16] bg-[#3B2F23] px-4 py-2 text-sm font-semibold text-[#F7F1E5] hover:bg-[#524131]"
              >
                <ArrowLeft className="h-4 w-4" />
                Return to Workspace
              </Link>
            </div>
          ) : (
            <>
              {/* Centered Document Title Header */}
              <div className="border-b border-[#DFD3C1] px-6 py-7 text-center sm:px-10">
                <input
                  type="text"
                  value={title}
                  readOnly={!isEditable}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Your Document Title"
                  className="w-full bg-transparent text-center text-3xl font-bold tracking-tight text-[#3B2F23] placeholder:text-[#A89682] focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-[#7A6A58]">
                  {isEditable
                    ? "Use H2 / H3 in the toolbar to create shaded section blocks"
                    : "Viewing in read-only mode"}
                </p>
              </div>

              {/* Rich Text Editor */}
              <RichTextEditor
                key={editorResetKey}
                content={content}
                editable={isEditable}
                onChange={handleContentChange}
              />
            </>
          )}
        </main>
      </div>

      {showShareModal && docId && (
        <ShareModal
          docId={docId}
          docTitle={title}
          shares={shares}
          onClose={() => setShowShareModal(false)}
          onSharesChange={setShares}
        />
      )}
    </div>
  );
}