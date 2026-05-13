"use client";

import { useState } from "react";
import { AlertTriangle, Eye, EyeOff, Heart, Loader2, LogOut, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
} from "firebase/auth";
import { useAuth } from "@/components/auth-provider";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export const ACCOUNT_SUPPORT_ACTION_CLASS =
  "inline-flex h-10 w-full items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-white px-1 text-[10px] font-semibold whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:h-11 sm:gap-2 sm:px-4 sm:text-sm";

export const ACCOUNT_SUPPORT_DESTRUCTIVE_CLASS =
  "inline-flex h-10 w-full items-center justify-center gap-1 rounded-2xl border border-rose-200 bg-rose-50 px-1 text-[10px] font-semibold whitespace-nowrap text-rose-700 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60 sm:h-11 sm:gap-2 sm:px-4 sm:text-sm";

const GOOGLE_ICON = (
  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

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
  const [showDialog, setShowDialog] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [reauthError, setReauthError] = useState("");

  const isGoogleUser = user?.providerData.some((p) => p.providerId === "google.com") ?? false;

  const handleSignOut = async () => {
    await logout();
    router.push("/");
  };

  const openDeleteDialog = () => {
    if (!user || busy) return;
    setPassword("");
    setShowPassword(false);
    setReauthError("");
    setShowDialog(true);
  };

  const closeDialog = () => {
    if (busy) return;
    setShowDialog(false);
    setPassword("");
    setReauthError("");
  };

  const performDeletion = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const idToken = await user.getIdToken(true);
      const response = await fetch("/api/profile/account", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!response.ok) {
        setReauthError("Could not delete your account right now. Please try again.");
        return;
      }
      await logout();
      router.push("/");
    } finally {
      setBusy(false);
    }
  };

  const handleReauthAndDelete = async () => {
    if (!user || busy) return;
    setReauthError("");
    setBusy(true);
    try {
      if (isGoogleUser) {
        await reauthenticateWithPopup(auth.currentUser!, new GoogleAuthProvider());
      } else {
        if (!password) {
          setReauthError("Please enter your password.");
          return;
        }
        const credential = EmailAuthProvider.credential(user.email!, password);
        await reauthenticateWithCredential(auth.currentUser!, credential);
      }
      setShowDialog(false);
      await performDeletion();
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
        setReauthError("Incorrect password. Please try again.");
      } else if (code === "auth/popup-closed-by-user") {
        setReauthError("Popup was closed. Press the button again to retry.");
      } else if (code === "auth/popup-blocked") {
        setReauthError("Your browser blocked the popup. Allow popups for this site and try again.");
      } else if (code === "auth/too-many-requests") {
        setReauthError("Too many attempts. Please wait and try again.");
      } else {
        setReauthError("Could not verify your identity. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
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
          onClick={openDeleteDialog}
          className={ACCOUNT_SUPPORT_DESTRUCTIVE_CLASS}
          disabled={busy}
        >
          <AlertTriangle className="h-4 w-4" />
          Delete Account
        </button>
      </div>

      <Dialog open={showDialog} onOpenChange={(open) => { if (!open) closeDialog(); }}>
        <DialogContent showCloseButton={!busy}>
          <DialogHeader>
            <DialogTitle>Delete your account</DialogTitle>
            <DialogDescription>
              This will permanently delete your account, listings, and profile.{" "}
              {isGoogleUser
                ? "Confirm with Google to continue."
                : "Enter your password to confirm."}
            </DialogDescription>
          </DialogHeader>

          {!isGoogleUser && (
            <div className="space-y-2">
              <Label htmlFor="reauth-password">Password</Label>
              <div className="relative">
                <Input
                  id="reauth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleReauthAndDelete(); }}
                  disabled={busy}
                  placeholder="Your current password"
                  className="h-11 rounded-2xl border-slate-200 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  disabled={busy}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 hover:text-slate-950 disabled:opacity-50"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {reauthError && (
            <p className="text-sm text-rose-600">{reauthError}</p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog} disabled={busy}>
              Cancel
            </Button>
            <Button
              onClick={handleReauthAndDelete}
              disabled={busy || (!isGoogleUser && !password)}
              className="gap-2 bg-rose-600 text-white hover:bg-rose-700"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isGoogleUser ? (
                <>{GOOGLE_ICON} Confirm with Google</>
              ) : (
                "Delete my account"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
