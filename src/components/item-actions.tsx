"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Loader2, Mail, MapPinned, Phone, Share2, User } from "lucide-react";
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
  directionsHref,
}: {
  itemId: string;
  itemType: "listing" | "flatmate";
  initialBookmarked?: boolean;
  showBookmark?: boolean;
  directionsHref?: string | null;
}) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [contact, setContact] = useState<ContactInfo | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [saving, setSaving] = useState(false);
  const [shared, setShared] = useState(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shareTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHideTimer = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const clearShareTimer = () => {
    if (shareTimerRef.current) {
      clearTimeout(shareTimerRef.current);
      shareTimerRef.current = null;
    }
  };

  const scheduleHide = () => {
    clearHideTimer();
    hideTimerRef.current = setTimeout(() => {
      setContact(null);
    }, 3000);
  };

  const scheduleSharedReset = () => {
    clearShareTimer();
    setShared(true);
    shareTimerRef.current = setTimeout(() => {
      setShared(false);
    }, 1800);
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

  const shareListing = async () => {
    if (itemType !== "listing") return;

    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    const shareData = {
      title: document?.title || "Flatmate Required",
      text: "Check out this listing",
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        scheduleSharedReset();
        return;
      }
      scheduleSharedReset();
    } catch {
      if (shareUrl && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl).catch(() => {});
        scheduleSharedReset();
      }
    }
  };

  useEffect(() => {
    return () => {
      clearHideTimer();
      clearShareTimer();
    };
  }, []);

  const isReady = !loading && !!user;

  return (
    <div className="space-y-2">
      {contact ? (
        <div className="space-y-2">
          {contact.email ? (
            <a
              href={`mailto:${contact.email}`}
              className="inline-flex h-11 w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              onMouseMove={scheduleHide}
              onMouseEnter={scheduleHide}
              onTouchStart={scheduleHide}
              onFocusCapture={scheduleHide}
            >
              <span className="inline-flex items-center gap-2">
                <Mail className="h-4 w-4 text-slate-500" />
                Email
              </span>
              <span className="truncate font-medium text-slate-500">{contact.email}</span>
            </a>
          ) : null}
          {contact.phone ? (
            <a
              href={`tel:${contact.phone}`}
              className="inline-flex h-11 w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              onMouseMove={scheduleHide}
              onMouseEnter={scheduleHide}
              onTouchStart={scheduleHide}
              onFocusCapture={scheduleHide}
            >
              <span className="inline-flex items-center gap-2">
                <Phone className="h-4 w-4 text-slate-500" />
                Call
              </span>
              <span className="truncate font-medium text-slate-500">{contact.phone}</span>
            </a>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          onClick={revealContact}
          disabled={revealing || loading}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
        >
          {revealing ? <Loader2 className="h-4 w-4 animate-spin" /> : <User className="h-4 w-4" />}
          {isReady ? "Contact" : "Sign in to continue"}
        </button>
      )}

      {itemType === "listing" && directionsHref ? (
        <a
          href={directionsHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
        >
          <MapPinned className="h-4 w-4" />
          Directions
        </a>
      ) : null}

      {showBookmark || itemType === "listing" ? (
        <div className="grid grid-cols-2 gap-2">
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
          ) : (
            <div />
          )}

          {itemType === "listing" ? (
            <button
              type="button"
              onClick={shareListing}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Share2 className="h-4 w-4" />
              {shared ? "Copied" : "Share"}
            </button>
          ) : (
            <div />
          )}
        </div>
      ) : null}
    </div>
  );
}
