"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Loader2, PencilLine, PauseCircle, PlayCircle, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth-provider";

export function ListingOwnerActions({
  listingId,
  isActive,
  compact = false,
  canResume = true,
}: {
  listingId: string;
  isActive: boolean;
  compact?: boolean;
  canResume?: boolean;
}) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false);

  const toggleActive = async () => {
    if (!user || busy) return;
    setBusy(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(`/api/listings/${listingId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ is_active: !isActive }),
      });

      if (!res.ok) return;
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const deleteListing = async () => {
    if (!user || busy) return;
    const confirmed = window.confirm("Delete this listing permanently?");
    if (!confirmed) return;

    setBusy(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(`/api/listings/${listingId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });

      if (!res.ok) return;
      router.refresh();
      router.push("/account");
    } finally {
      setBusy(false);
    }
  };

  const sizeClasses = compact ? "h-8 px-2.5 text-[10px] sm:px-3 sm:text-[11px]" : "h-10 px-4 text-xs";
  const containerClasses = compact ? "grid grid-cols-4 gap-2" : "flex flex-wrap gap-2";
  const buttonClasses = compact ? "w-full justify-center whitespace-nowrap" : "";

  return (
    <div className={containerClasses}>
      <Link
        href={`/listings/${listingId}`}
        className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white font-semibold text-slate-700 transition-colors hover:bg-slate-50 ${sizeClasses} ${buttonClasses}`}
      >
        <Eye className="h-3.5 w-3.5" />
        View
      </Link>

      <Link
        href={`/listings/${listingId}/edit`}
        className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white font-semibold text-slate-700 transition-colors hover:bg-slate-50 ${sizeClasses} ${buttonClasses}`}
      >
        <PencilLine className="h-3.5 w-3.5" />
        Edit
      </Link>

      <button
        type="button"
        onClick={toggleActive}
        disabled={busy || loading || (!isActive && !canResume)}
        title={!isActive && !canResume ? "Pause other listings first" : undefined}
        className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 ${sizeClasses} ${buttonClasses}`}
      >
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : isActive ? (
          <PauseCircle className="h-3.5 w-3.5" />
        ) : (
          <PlayCircle className="h-3.5 w-3.5" />
        )}
        {isActive ? "Pause" : "Resume"}
      </button>

      <button
        type="button"
        onClick={deleteListing}
        disabled={busy || loading}
        className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 ${sizeClasses} ${buttonClasses}`}
      >
        <Trash2 className="h-3.5 w-3.5" />
        Delete
      </button>
    </div>
  );
}
