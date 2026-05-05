"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Loader2, PencilLine, PauseCircle, PlayCircle, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth-provider";

type FlatmateProfile = {
  id: string;
  is_visible: boolean;
  budget_min: number | string | null;
  budget_max: number | string | null;
  preferred_areas: string[];
  gender_preference: string;
  move_in_date: string | null;
  room_type: string | null;
  about: string | null;
  share_phone: boolean;
  amenities: string[];
  highlights: string[];
};

export function FlatmateOwnerActions({
  profile,
  isVisible,
}: {
  profile: FlatmateProfile;
  isVisible: boolean;
}) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  const toNumberOrNull = (value: number | string | null) => (value === null || value === "" ? null : Number(value));

  const saveProfile = async (nextVisible: boolean) => {
    if (!user || busy) return;
    setBusy(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch("/api/profile/flatmate", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          is_visible: nextVisible,
          budget_min: toNumberOrNull(profile.budget_min),
          budget_max: toNumberOrNull(profile.budget_max),
          preferred_areas: profile.preferred_areas,
          gender_preference: profile.gender_preference,
          move_in_date: profile.move_in_date,
          room_type: profile.room_type,
          about: profile.about,
          share_phone: profile.share_phone,
          amenities: profile.amenities,
          highlights: profile.highlights,
        }),
      });

      if (res.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const deleteProfile = async () => {
    if (!user || busy) return;
    const confirmed = window.confirm("Delete this flatmate profile permanently?");
    if (!confirmed) return;

    setBusy(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch("/api/profile/flatmate", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });

      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const cls = "inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60";

  return (
    <div className="flex flex-wrap gap-2 justify-end">
      <Link href={`/flatmates/${profile.id}`} className={cls}>
        <Eye className="h-3.5 w-3.5" />
        View
      </Link>

      <Link href="/listings/new/flatmate" className={cls}>
        <PencilLine className="h-3.5 w-3.5" />
        Edit
      </Link>

      <button type="button" onClick={() => saveProfile(!isVisible)} disabled={busy || loading} className={cls}>
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : isVisible ? (
          <PauseCircle className="h-3.5 w-3.5" />
        ) : (
          <PlayCircle className="h-3.5 w-3.5" />
        )}
        {isVisible ? "Hide" : "Show"}
      </button>

      <button type="button" onClick={deleteProfile} disabled={busy || loading} className={cls}>
        <Trash2 className="h-3.5 w-3.5" />
        Delete
      </button>
    </div>
  );
}
