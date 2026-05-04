"use client";

import { useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  GoogleAuthProvider,
  RecaptchaVerifier,
  getMultiFactorResolver,
  PhoneAuthProvider,
  PhoneMultiFactorGenerator,
  signInWithPopup,
  type MultiFactorResolver,
} from "firebase/auth";
import { AlertCircle, Loader2 } from "lucide-react";
import { auth } from "@/lib/firebase";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";

type AuthMode = "login" | "signup";
type AuthError = { code?: string; message: string; customData?: { operationType?: string } };
type MultiFactorError = Parameters<typeof getMultiFactorResolver>[1];

const GOOGLE_ICON = (
  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

export function AuthPage({ initialMode = "login" }: { initialMode?: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<AuthMode>(searchParams.get("mode") === "signup" ? "signup" : initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showMfa, setShowMfa] = useState(false);
  const [mfaOtp, setMfaOtp] = useState("");
  const [mfaVerificationId, setMfaVerificationId] = useState("");
  const [mfaResolver, setMfaResolver] = useState<MultiFactorResolver | null>(null);
  const recaptchaVerifier = useRef<RecaptchaVerifier | null>(null);

  const title = mode === "login" ? "Sign in to FlatMate." : "Create your FlatMate access.";
  const subtitle =
    mode === "login"
      ? "Use your Nirma University Google account to browse verified listings, save items, and post housing."
      : "Sign up with your Nirma University Google account and enter the verified marketplace.";

  const initRecaptcha = () => {
    if (recaptchaVerifier.current) {
      try {
        recaptchaVerifier.current.clear();
      } catch {}
      recaptchaVerifier.current = null;
    }
    const container = document.getElementById("recaptcha-container");
    if (!container) return;
    recaptchaVerifier.current = new RecaptchaVerifier(auth, container, { size: "invisible" });
  };

  const syncWithBackend = async (idToken: string, profileData?: unknown) => {
    await fetch("/api/auth/verify-firebase-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, profileData }),
    });
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    router.replace(`/auth?mode=${nextMode}`);
  };

  const handleGoogleAuth = async () => {
    setLoading(true);
    setError("");
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ hd: "nirmauni.ac.in" });
      const result = await signInWithPopup(auth, provider);

      const email = result.user.email || "";
      if (!email.endsWith("@nirmauni.ac.in")) {
        await auth.signOut();
        setError("Only @nirmauni.ac.in Google accounts are allowed.");
        return;
      }

      const idToken = await result.user.getIdToken();
      await syncWithBackend(idToken, { fullName: result.user.displayName, avatarUrl: result.user.photoURL });
      router.push("/browse");
    } catch (error) {
      const err = error as AuthError;
      if (err.code === "auth/multi-factor-auth-required") {
        try {
          const resolver = getMultiFactorResolver(auth, err as MultiFactorError);
          setMfaResolver(resolver);
          initRecaptcha();
          const phoneAuthProvider = new PhoneAuthProvider(auth);
          const verificationId = await phoneAuthProvider.verifyPhoneNumber(
            { multiFactorHint: resolver.hints[0], session: resolver.session },
            recaptchaVerifier.current!
          );
          setMfaVerificationId(verificationId);
          setShowMfa(true);
        } catch (mfaErr) {
          setError(`Failed to start 2FA: ${(mfaErr as Error).message}`);
        }
        return;
      }
      if (err.code !== "auth/popup-closed-by-user") {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleMfaVerify = async () => {
    if (mfaOtp.length !== 6 || !mfaResolver || !mfaVerificationId) return;
    setLoading(true);
    setError("");
    try {
      const credential = PhoneAuthProvider.credential(mfaVerificationId, mfaOtp);
      const assertion = PhoneMultiFactorGenerator.assertion(credential);
      const result = await mfaResolver.resolveSignIn(assertion);
      const idToken = await result.user.getIdToken();
      await syncWithBackend(idToken, { fullName: result.user.displayName, avatarUrl: result.user.photoURL });
      router.push("/browse");
    } catch {
      setError("Invalid code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={title}
      subtitle={subtitle}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
          <span>{mode === "login" ? "New here?" : "Already have an account?"}</span>
          <button
            onClick={() => switchMode(mode === "login" ? "signup" : "login")}
            className="font-medium text-slate-950 underline underline-offset-4"
          >
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </div>
      }
    >
      <div className="mb-5 inline-flex rounded-full border border-slate-200 bg-slate-50 p-1 text-sm font-medium text-slate-500">
        <button
          type="button"
          onClick={() => switchMode("login")}
          className={`rounded-full px-4 py-2 transition-colors ${mode === "login" ? "bg-white text-slate-950 shadow-sm" : "hover:text-slate-950"}`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => switchMode("signup")}
          className={`rounded-full px-4 py-2 transition-colors ${mode === "signup" ? "bg-white text-slate-950 shadow-sm" : "hover:text-slate-950"}`}
        >
          Create account
        </button>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {showMfa ? (
        <div className="space-y-5">
          <div className="flex justify-center">
            <InputOTP maxLength={6} value={mfaOtp} onChange={setMfaOtp}>
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
              </InputOTPGroup>
              <InputOTPSeparator />
              <InputOTPGroup>
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          </div>
          <Button onClick={handleMfaVerify} disabled={loading || mfaOtp.length !== 6} className="h-12 w-full rounded-2xl bg-slate-950 font-semibold text-white hover:bg-slate-800">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify and continue"}
          </Button>
          <button
            onClick={() => {
              setShowMfa(false);
              setMfaOtp("");
              setError("");
            }}
            className="w-full text-sm text-slate-500 hover:text-slate-950"
          >
            Back
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <Button onClick={handleGoogleAuth} disabled={loading} variant="outline" className="h-14 w-full justify-start gap-3 rounded-2xl border-slate-200 bg-white text-slate-950 hover:bg-slate-50">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : GOOGLE_ICON}
            Continue with Google
          </Button>
          <p className="text-xs leading-relaxed text-slate-500">
            Only <span className="font-semibold text-slate-950">@nirmauni.ac.in</span> Google accounts are accepted.
          </p>
        </div>
      )}

      <div id="recaptcha-container" />
    </AuthShell>
  );
}
