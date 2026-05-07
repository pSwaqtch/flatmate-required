"use client";

import { useState } from "react";
import { AlertTriangle, Heart, LogOut, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";

export const ACCOUNT_SUPPORT_ACTION_CLASS =
  "inline-flex h-10 w-full items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-white px-1 text-[10px] font-semibold whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:h-11 sm:gap-2 sm:px-4 sm:text-sm";

export const ACCOUNT_SUPPORT_DESTRUCTIVE_CLASS =
  "inline-flex h-10 w-full items-center justify-center gap-1 rounded-2xl border border-rose-200 bg-rose-50 px-1 text-[10px] font-semibold whitespace-nowrap text-rose-700 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60 sm:h-11 sm:gap-2 sm:px-4 sm:text-sm";

type AccountSupportActionsProps = {
  supportEmail: string;
  supportSubject: string;
  supportUsSubject: string;
};

export function AccountSupportActions({
  supportEmail,
  supportSubject,
  supportUsSubject,
}: AccountSupportActionsProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleSignOut = async () => {
    await logout();
    router.push("/");
  };

  const handleDeleteAccount = async () => {
    if (!user || busy) return;

    const confirmed = window.confirm("Delete your account permanently?");
    if (!confirmed) return;

    setBusy(true);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch("/api/profile/account", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });

      if (!response.ok) {
        window.alert("Could not delete your account right now.");
        return;
      }

      await logout();
      router.push("/");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 grid grid-cols-2 gap-1.5 lg:grid-cols-4">
      <a href={`mailto:${supportEmail}?subject=${supportSubject}`} className={ACCOUNT_SUPPORT_ACTION_CLASS}>
        <Mail className="h-4 w-4" />
        Contact us
      </a>
      <a href={`mailto:${supportEmail}?subject=${supportUsSubject}`} className={ACCOUNT_SUPPORT_ACTION_CLASS}>
        <Heart className="h-4 w-4" />
        Support us
      </a>
      <button type="button" onClick={handleSignOut} className={ACCOUNT_SUPPORT_ACTION_CLASS} disabled={busy}>
        <LogOut className="h-4 w-4" />
        Sign Out
      </button>
      <button
        type="button"
        onClick={handleDeleteAccount}
        className={ACCOUNT_SUPPORT_DESTRUCTIVE_CLASS}
        disabled={busy}
      >
        <AlertTriangle className="h-4 w-4" />
        Delete Account
      </button>
    </div>
  );
}
