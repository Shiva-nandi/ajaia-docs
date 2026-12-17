"use client";

import { useEffect, useState } from "react";
import { X, Trash2, UserPlus } from "lucide-react";

export interface ShareEntry {
  user_id: string;
  name: string;
  email: string;
  avatar_color: string;
  role: "editor" | "viewer";
}

interface DemoUser {
  id: string;
  name: string;
  email: string;
  avatar_color: string;
}

interface ShareModalProps {
  docId: string;
  docTitle: string;
  shares: ShareEntry[];
  onClose: () => void;
  onSharesChange: (nextShares: ShareEntry[]) => void;
}

export default function ShareModal({
  docId,
  docTitle,
  shares,
  onClose,
  onSharesChange,
}: ShareModalProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"editor" | "viewer">("viewer");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [allUsers, setAllUsers] = useState<DemoUser[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    async function loadUsers() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        setCurrentUserId(data.currentUser?.id ?? null);
        setAllUsers(data.users ?? []);
      } catch {
        // Silently ignore; manual typing still works
      }
    }
    loadUsers();
  }, []);

  const sharedIds = new Set(shares.map((s) => s.user_id));
  const query = email.trim().toLowerCase();
  const suggestions = allUsers.filter((u) => {
    if (u.id === currentUserId) return false;
    if (sharedIds.has(u.id)) return false;
    if (!query) return true;
    return (
      u.email.toLowerCase().includes(query) ||
      u.name.toLowerCase().includes(query)
    );
  });

  async function handleShare(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/documents/${docId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to share document.");
        return;
      }
      const next = shares.filter((s) => s.user_id !== data.share.user_id);
      onSharesChange([...next, data.share]);
      setEmail("");
      setShowSuggestions(false);
    } catch {
      setError("Network error while sharing.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(userId: string) {
    setError(null);
    try {
      const res = await fetch(`/api/documents/${docId}/shares/${userId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to revoke access.");
        return;
      }
      onSharesChange(shares.filter((s) => s.user_id !== userId));
    } catch {
      setError("Network error while revoking access.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#231C16]/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border-2 border-[#231C16] bg-[#F7F1E5] p-6 text-[#3B2F23] shadow-[6px_6px_0px_#231C16]">
        <div className="mb-4 flex items-start justify-between border-b border-[#DFD3C1] pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#231C16]">Share document</h2>
            <p className="text-xs text-[#7A6A58]">{docTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#7A6A58] hover:bg-[#E9DAC3] hover:text-[#231C16]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleShare} className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="email"
                required
                value={email}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Click or type a name/email..."
                autoComplete="off"
                className="w-full rounded-lg border-2 border-[#231C16]/70 bg-[#FFFCF6] px-3 py-2 text-sm text-[#231C16] placeholder:text-[#9A8A78] focus:border-[#231C16] focus:outline-none"
              />
              {showSuggestions && suggestions.length > 0 && (
                <ul className="absolute left-0 right-0 z-10 mt-1 max-h-48 overflow-y-auto rounded-lg border-2 border-[#231C16] bg-[#F7F1E5] py-1 shadow-[4px_4px_0px_#231C16]">
                  {suggestions.map((u) => (
                    <li key={u.id}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setEmail(u.email);
                          setShowSuggestions(false);
                        }}
                        className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-[#E9DAC3]"
                      >
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                          style={{ backgroundColor: u.avatar_color }}
                        >
                          {u.name.charAt(0)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#231C16]">
                            {u.name}
                          </p>
                          <p className="truncate text-xs text-[#7A6A58]">
                            {u.email}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "editor" | "viewer")}
              className="rounded-lg border-2 border-[#231C16]/70 bg-[#EFE9DE] px-2.5 py-2 text-sm font-semibold text-[#231C16] focus:border-[#231C16] focus:outline-none"
            >
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
            </select>
          </div>

          {error && (
            <p className="rounded-lg border border-[#C98A7E] bg-[#F5E0DC] px-3 py-2 text-xs text-[#7A2E22]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-[#231C16] bg-[#3B2F23] px-4 py-2 text-sm font-semibold text-[#F7F1E5] transition hover:bg-[#524131] disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            {busy ? "Sharing..." : "Grant access"}
          </button>
        </form>

        <div className="mt-6">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8B6B43]">
            People with access
          </h3>
          {shares.length === 0 ? (
            <p className="rounded-lg bg-[#EFE9DE] px-3 py-2.5 text-xs text-[#7A6A58]">
              Not shared with anyone yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {shares.map((s) => (
                <li
                  key={s.user_id}
                  className="flex items-center justify-between rounded-lg border border-[#DFD3C1] bg-[#EFE9DE] px-3 py-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white"
                      style={{ backgroundColor: s.avatar_color }}
                    >
                      {s.name.charAt(0)}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#231C16]">
                        {s.name}
                      </p>
                      <p className="text-xs text-[#7A6A58]">{s.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#DFC9AA] px-2 py-0.5 text-xs font-semibold capitalize text-[#4A331C]">
                      {s.role}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRevoke(s.user_id)}
                      className="rounded-md p-1.5 text-[#7A6A58] hover:bg-[#F5E0DC] hover:text-[#7A2E22]"
                      title="Revoke access"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}