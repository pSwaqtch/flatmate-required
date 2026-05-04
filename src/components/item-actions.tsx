"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Bookmark, Loader2, Mail, Phone } from "lucide-react";
import { useAuth } from "@/components/auth-provider";

type ContactInfo = {
  email?: string | null;
  phone?: string | null;
};

export function ItemActions({
  itemId,
  itemType,
  initialBookmarked = false,
  showBookmark = itemType === "listing",
}: {
  itemId: string;
  itemType: "listing" | "flatmate";
  initialBookmarked?: boolean;
  showBookmark?: boolean;
}) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [contact, setContact] = useState<ContactInfo | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [saving, setSaving] = useState(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHideTimer = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const scheduleHide = () => {
    clearHideTimer();
    hideTimerRef.current = setTimeout(() => {
      setContact(null);
    }, 3000);
  };

  const revealContact = async () => {
    if (!user) {
      router.push("/auth");
      return;
    }

    setRevealing(true);
    try {
      const idToken = await user.getIdToken();
      const basePath = `/api/${itemType === "listing" ? "listings" : "flatmates"}/${itemId}/contact`;
      const grantRes = await fetch(basePath, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });

      if (!grantRes.ok) return;

      const res = await fetch(basePath, {
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });

      if (!res.ok) return;
      const data = (await res.json()) as ContactInfo;
      setContact(data);
      scheduleHide();
    } finally {
      setRevealing(false);
    }
  };

  const toggleBookmark = async () => {
    if (!user) {
      router.push("/auth");
      return;
    }

    setSaving(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ listingId: itemId }),
      });

      if (!res.ok) return;
      const data = await res.json();
      setBookmarked(Boolean(data.isBookmarked));
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => clearHideTimer, []);

  const isReady = !loading && !!user;

  return (
    <div className="space-y-2">
      {contact ? (
        <div
          className="space-y-3"
          onMouseMove={scheduleHide}
          onMouseEnter={scheduleHide}
          onTouchStart={scheduleHide}
          onFocusCapture={scheduleHide}
        >
          {contact.email ? (
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Email</p>
                <a href={`mailto:${contact.email}`} className="mt-1 block truncate text-sm font-medium text-slate-950 hover:text-slate-600">
                  {contact.email}
                </a>
              </div>
            </div>
          ) : null}
          {contact.phone ? (
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Phone</p>
                <a href={`tel:${contact.phone}`} className="mt-1 block truncate text-sm font-medium text-slate-950 hover:text-slate-600">
                  {contact.phone}
                </a>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          onClick={revealContact}
          disabled={revealing || loading}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
        >
          {revealing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUpRight className="h-4 w-4" />}
          {isReady ? "Reveal contact" : "Sign in to continue"}
        </button>
      )}

      {showBookmark ? (
        <button
          type="button"
          onClick={toggleBookmark}
          disabled={saving || loading}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bookmark className={`h-4 w-4 ${bookmarked ? "fill-current" : ""}`} />}
          {bookmarked ? "Saved" : "Save"}
        </button>
      ) : null}
    </div>
  );
}
