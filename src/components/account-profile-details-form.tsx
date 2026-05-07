"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { NIRMA_BRANCHES } from "@/constants";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { UserProfile } from "@/types";

type Props = {
  profile: Pick<UserProfile, "branch" | "year_of_study">;
};

const YEAR_OPTIONS = [1, 2, 3, 4, 5];

export function AccountProfileDetailsForm({ profile }: Props) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const initialBranch = profile.branch || "";
  const initialYear = profile.year_of_study ? String(profile.year_of_study) : "";
  const [branch, setBranch] = useState(profile.branch || "");
  const [year, setYear] = useState(profile.year_of_study ? String(profile.year_of_study) : "");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const hasChanges = branch !== initialBranch || year !== initialYear;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!hasChanges || authLoading) return;
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const idToken = await user?.getIdToken();
      if (!idToken) {
        setError("Please sign in again to save profile details.");
        return;
      }

      const response = await fetch("/api/profile/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          branch: branch || null,
          year_of_study: year ? Number(year) : null,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.message || data.error || "Could not save profile details.");
        return;
      }

      setMessage("Saved");
      router.refresh();
    } catch {
      setError("Could not save profile details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-5 rounded-[1.5rem] border border-slate-200 bg-white p-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">Profile details</h2>
        </div>
        {message ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {message}
          </span>
        ) : null}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="profile-branch" className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Branch
          </Label>
          <select
            id="profile-branch"
            value={branch}
            onChange={(event) => {
              setBranch(event.target.value);
              setMessage("");
            }}
            className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 outline-none transition-colors focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
          >
            <option value="">Not shared</option>
            {NIRMA_BRANCHES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-year" className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Year
          </Label>
          <select
            id="profile-year"
            value={year}
            onChange={(event) => {
              setYear(event.target.value);
              setMessage("");
            }}
            className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 outline-none transition-colors focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
          >
            <option value="">Not shared</option>
            {YEAR_OPTIONS.map((item) => (
              <option key={item} value={item}>
                Year {item}
              </option>
            ))}
          </select>
        </div>

        {hasChanges ? (
          <Button type="submit" disabled={loading || authLoading} className="h-11 rounded-2xl bg-slate-950 px-5 text-sm font-semibold text-white hover:bg-slate-800">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save
          </Button>
        ) : null}
      </div>

      {error ? <p className="mt-3 text-xs font-medium text-red-600">{error}</p> : null}
    </form>
  );
}
