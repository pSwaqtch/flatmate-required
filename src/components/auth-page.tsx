"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  RecaptchaVerifier,
  getMultiFactorResolver,
  PhoneAuthProvider,
  PhoneMultiFactorGenerator,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type MultiFactorResolver,
} from "firebase/auth";
import { AlertCircle, Loader2 } from "lucide-react";
import { auth } from "@/lib/firebase";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { SUPPORTED_UNIVERSITIES, SUPPORTED_UNIVERSITY_LABEL, isSupportedUniversityEmail } from "@/constants";

type AuthMode = "login" | "signup";
type AuthError = { code?: string; message: string; customData?: { operationType?: string } };
type MultiFactorError = Parameters<typeof getMultiFactorResolver>[1];
type AuthSyncResponse = { error?: string };
type PhoneLoginResponse = { email?: string; error?: string; message?: string };
const EMAIL_VERIFICATION_BYPASS = new Set(["test@nirmauni.ac.in", "test@adaniuni.ac.in"]);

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
  const [notice, setNotice] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showMfa, setShowMfa] = useState(false);
  const [mfaOtp, setMfaOtp] = useState("");
  const [mfaVerificationId, setMfaVerificationId] = useState("");
  const [mfaResolver, setMfaResolver] = useState<MultiFactorResolver | null>(null);
  const recaptchaVerifier = useRef<RecaptchaVerifier | null>(null);

  const title = mode === "login" ? "Sign in to FlatMate." : "Create your FlatMate access.";
  const subtitle =
    mode === "login"
      ? "Use your student account to browse verified listings, save items, and post housing."
      : "Sign up with your university email and enter the verified marketplace.";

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
    const res = await fetch("/api/auth/verify-firebase-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, profileData }),
    });
    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as AuthSyncResponse | null;
      throw new Error(payload?.error || "Could not create your session. Please try again.");
    }
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
    router.replace(`/auth?mode=${nextMode}`);
  };

  const startMfaFlow = async (err: AuthError) => {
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
  };

  const getAuthErrorMessage = (err: AuthError) => {
    if (err.code === "auth/invalid-credential") return "Incorrect email/phone or password.";
    if (err.code === "auth/email-already-in-use") return "An account already exists for this email. Sign in instead.";
    if (err.code === "auth/weak-password") return "Use a password with at least 6 characters.";
    if (err.code === "auth/too-many-requests") return "Too many attempts. Wait a bit and try again.";
    if (err.code === "auth/operation-not-allowed") return "Email/password login is not enabled in Firebase yet.";
    return err.message || "Authentication failed. Please try again.";
  };

  const resolveLoginEmail = async (identifier: string) => {
    const normalizedIdentifier = identifier.trim().toLowerCase();
    if (normalizedIdentifier.includes("@")) {
      if (!isSupportedUniversityEmail(normalizedIdentifier)) {
        throw new Error(`Use your ${SUPPORTED_UNIVERSITY_LABEL} email address.`);
      }
      return normalizedIdentifier;
    }

    const res = await fetch("/api/auth/resolve-phone-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: normalizedIdentifier }),
    });
    const payload = (await res.json().catch(() => null)) as PhoneLoginResponse | null;

    if (!res.ok || !payload?.email) {
      throw new Error(payload?.message || payload?.error || "No verified account found for this phone number.");
    }

    return payload.email;
  };

  const handleEmailPasswordAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const identifier = email.trim();
    const trimmedName = fullName.trim();

    if (mode === "signup" && !isSupportedUniversityEmail(identifier)) {
      setError(`Use your ${SUPPORTED_UNIVERSITY_LABEL} email address.`);
      return;
    }
    if (mode === "signup" && trimmedName.length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");
    try {
      const normalizedEmail = mode === "login" ? await resolveLoginEmail(identifier) : identifier.toLowerCase();
      const result =
        mode === "signup"
          ? await createUserWithEmailAndPassword(auth, normalizedEmail, password)
          : await signInWithEmailAndPassword(auth, normalizedEmail, password);

      if (mode === "signup" && trimmedName && result.user.displayName !== trimmedName) {
        await updateProfile(result.user, { displayName: trimmedName });
      }

      if (!result.user.emailVerified && !EMAIL_VERIFICATION_BYPASS.has(normalizedEmail)) {
        await sendEmailVerification(result.user, {
          url: `${window.location.origin}/auth?mode=login`,
        });
        await auth.signOut();
        setPassword("");
        setMode("login");
        router.replace("/auth?mode=login");
        setNotice("Verification link sent. Verify your university email, then sign in.");
        return;
      }

      const idToken = await result.user.getIdToken(true);
      await syncWithBackend(idToken, {
        fullName: trimmedName || result.user.displayName,
        avatarUrl: result.user.photoURL,
      });
      router.push("/browse");
    } catch (error) {
      const err = error as AuthError;
      if (err.code === "auth/multi-factor-auth-required") {
        try {
          await startMfaFlow(err);
        } catch (mfaErr) {
          setError(`Failed to start 2FA: ${(mfaErr as Error).message}`);
        }
        return;
      }
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);

      const email = result.user.email || "";
      if (!isSupportedUniversityEmail(email)) {
        await auth.signOut();
        setError("Only supported university Google accounts are allowed.");
        return;
      }

      const idToken = await result.user.getIdToken();
      await syncWithBackend(idToken, { fullName: result.user.displayName, avatarUrl: result.user.photoURL });
      router.push("/browse");
    } catch (error) {
      const err = error as AuthError;
      if (err.code === "auth/multi-factor-auth-required") {
        try {
          await startMfaFlow(err);
        } catch (mfaErr) {
          setError(`Failed to start 2FA: ${(mfaErr as Error).message}`);
        }
        return;
      }
      if (err.code !== "auth/popup-closed-by-user") {
        setError(getAuthErrorMessage(err));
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

      {notice && (
        <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {notice}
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
          <form onSubmit={handleEmailPasswordAuth} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="full-name">Full name</Label>
                <Input
                  id="full-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  disabled={loading}
                  className="h-12 rounded-2xl border-slate-200 bg-white px-4"
                  placeholder="Your name"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">{mode === "login" ? "University email or phone" : "University email"}</Label>
              <Input
                id="email"
                type={mode === "login" ? "text" : "email"}
                autoComplete={mode === "login" ? "username" : "email"}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={loading}
                className="h-12 rounded-2xl border-slate-200 bg-white px-4"
                placeholder={mode === "login" ? "name@college.ac.in or +91 phone" : "name@college.ac.in"}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={loading}
                className="h-12 rounded-2xl border-slate-200 bg-white px-4"
                placeholder="Minimum 6 characters"
              />
            </div>
            <Button type="submit" disabled={loading} className="h-12 w-full rounded-2xl bg-slate-950 font-semibold text-white hover:bg-slate-800">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "login" ? "Sign in with email" : "Create account"}
            </Button>
          </form>

          <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            or
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <Button onClick={handleGoogleAuth} disabled={loading} variant="outline" className="h-14 w-full justify-start gap-3 rounded-2xl border-slate-200 bg-white text-slate-950 hover:bg-slate-50">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : GOOGLE_ICON}
            Continue with Google
          </Button>
          <p className="text-xs leading-relaxed text-slate-500">
            Supported universities:{" "}
            <span className="font-semibold text-slate-950">
              {SUPPORTED_UNIVERSITIES.map((university) => university.name).join(", ")}
            </span>
            .
          </p>
        </div>
      )}

      <div id="recaptcha-container" />
    </AuthShell>
  );
}
