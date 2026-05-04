"use client";

import { useState } from "react";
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
  showBookmark = true,
}: {
  itemId: string;
  itemType: "listing" | "flatmate";
  initialBookmarked?: boolean;
  showBookmark?: boolean;
}) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [saving, setSaving] = useState(false);
  const [contact, setContact] = useState<ContactInfo | null>(null);
  const [revealing, setRevealing] = useState(false);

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

  const revealContact = async () => {
    if (!user) {
      router.push("/auth");
      return;
    }

    setRevealing(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(`/api/${itemType === "listing" ? "listings" : "flatmates"}/${itemId}/contact`, {
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });

      if (!res.ok) return;
      const data = (await res.json()) as ContactInfo;
      setContact(data);
    } finally {
      setRevealing(false);
    }
  };

  const isReady = !loading && !!user;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Actions</p>
        <div className="mt-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={revealContact}
            disabled={revealing || loading}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
          >
            {revealing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUpRight className="h-4 w-4" />}
            {isReady ? "Reveal contact" : "Sign in to continue"}
          </button>

          {showBookmark && (
            <button
              type="button"
              onClick={toggleBookmark}
              disabled={saving || loading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bookmark className={`h-4 w-4 ${bookmarked ? "fill-current" : ""}`} />}
              {bookmarked ? "Saved" : "Save"}
            </button>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Contact</p>
        <div className="mt-3 space-y-3">
          {contact ? (
            <>
              <div className="flex items-start gap-3 text-sm text-slate-700">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <div>
                  <p className="font-medium text-slate-950">Email</p>
                  <a href={`mailto:${contact.email || ""}`} className="text-slate-600 hover:text-slate-950">
                    {contact.email || "Not available"}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3 text-sm text-slate-700">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <div>
                  <p className="font-medium text-slate-950">Phone</p>
                  {contact.phone ? (
                    <a href={`tel:${contact.phone}`} className="text-slate-600 hover:text-slate-950">
                      {contact.phone}
                    </a>
                  ) : (
                    <p className="text-slate-500">Not shared</p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm leading-relaxed text-slate-500">
              Contact details stay hidden until you reveal them.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
