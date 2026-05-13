"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  applyActionCode,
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
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { auth } from "@/lib/firebase";
import { formatFirebasePhoneAuthError } from "@/lib/firebase-phone-auth";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { isSupportedUniversityEmail } from "@/constants";

type AuthStep = "lookup" | "signin" | "signup";
type AuthError = { code?: string; message: string; customData?: { operationType?: string } };
type MultiFactorError = Parameters<typeof getMultiFactorResolver>[1];
type AuthSyncResponse = { error?: string; uid?: string; email?: string };
const EMAIL_VERIFICATION_BYPASS = new Set(["test@nirmauni.ac.in", "test@adaniuni.ac.in"]);

const GOOGLE_ICON = (
  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);
const SUPPORT_EMAIL = "krupalvirani@gmail.com";
const IS_DEVELOPMENT = process.env.NODE_ENV !== "production";

const isStrongPassword = (value: string) =>
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(value);

const getPasswordRequirementErrors = (value: string) => {
  const missing: string[] = [];
  if (value.length < 8) missing.push("at least 8 characters");
  if (!/[A-Z]/.test(value)) missing.push("one uppercase letter");
  if (!/[a-z]/.test(value)) missing.push("one lowercase letter");
  if (!/\d/.test(value)) missing.push("one number");
  if (!/[^A-Za-z0-9]/.test(value)) missing.push("one symbol");
  return missing;
};

const formatPasswordRequirementError = (value: string) => {
  const missing = getPasswordRequirementErrors(value);
  if (missing.length === 0) return "";
  if (missing.length === 1) return `Password must include ${missing[0]}.`;
  const last = missing[missing.length - 1];
  return `Password must include ${missing.slice(0, -1).join(", ")}, and ${last}.`;
};

export function AuthPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState<AuthStep>("lookup");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resolvedEmail, setResolvedEmail] = useState("");
  const [showMfa, setShowMfa] = useState(false);
  const [mfaOtp, setMfaOtp] = useState("");
  const [mfaVerificationId, setMfaVerificationId] = useState("");
  const [mfaResolver, setMfaResolver] = useState<MultiFactorResolver | null>(null);
  const recaptchaVerifier = useRef<RecaptchaVerifier | null>(null);

  const verifyMode = searchParams.get("mode");
  const verifyOobCode = searchParams.get("oobCode");

  useEffect(() => {
    if (verifyMode !== "verifyEmail" || !verifyOobCode) return;
    applyActionCode(auth, verifyOobCode)
      .then(() => {
        setNotice("Email verified! You can now sign in.");
        router.replace("/auth");
      })
      .catch(() => {
        setError("Verification link is invalid or has expired. Please sign in to receive a new one.");
        router.replace("/auth");
      });
  }, [verifyMode, verifyOobCode, router]);

  const isSignup = step === "signup";
  const isLookup = step === "lookup";
  const formConfig = {
    title: isLookup ? "Welcome to FlatMate." : isSignup ? "Create your account." : "Sign in to FlatMate.",
    subtitle: isLookup
      ? "Enter your university email to continue."
      : isSignup
        ? "Set your details to create your account."
        : "Enter your password to continue.",
    submitLabel: isLookup ? "Continue" : isSignup ? "Create account" : "Sign in",
    emailLabel: "University email",
    emailPlaceholder: "name@university.edu.in",
    emailType: "email",
    emailAutoComplete: "email",
    passwordAutoComplete: isSignup ? "new-password" : "current-password",
    showFullName: isSignup,
    showGoogle: isLookup,
  } as const;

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

  const getCurrentHost = () => (typeof window !== "undefined" ? window.location.host : "");

  const syncWithBackend = async (idToken: string, profileData?: unknown) => {
    const res = await fetch("/api/auth/verify-firebase-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, profileData }),
    });
    const payload = (await res.json().catch(() => null)) as AuthSyncResponse | null;
    if (!res.ok) {
      const msg = payload?.error || "Could not create your session. Please try again.";
      if (msg.includes("verify your email")) {
        await auth.signOut();
      }
      throw new Error(msg);
    }

    return payload;
  };

  const setDevSessionCookie = (uid?: string) => {
    if (!uid || process.env.NODE_ENV === "production") return;
    document.cookie = `dev_session_uid=${encodeURIComponent(uid)}; path=/; max-age=${60 * 60 * 24 * 5}; samesite=lax`;
  };

  const resetFlow = () => {
    setStep("lookup");
    setResolvedEmail("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setFullName("");
    setError("");
    setNotice("");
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
    if (err.code === "auth/invalid-credential") return "Incorrect email or password.";
    if (err.code === "auth/email-already-in-use") return "An account already exists for this email. Sign in instead.";
    if (err.code === "auth/weak-password") return formatPasswordRequirementError(password) || "Password does not meet the required strength.";
    if (err.code === "auth/too-many-requests") return "Too many attempts. Wait a bit and try again.";
    if (err.code === "auth/operation-not-allowed") return "Email/password login is not enabled in Firebase yet.";
    if (err.code === "auth/captcha-check-failed") return formatFirebasePhoneAuthError(err, getCurrentHost());
    if (IS_DEVELOPMENT && err.message) return err.message;
    return "Authentication failed. Please try again.";
  };

  const getSafeDetails = (message?: string, fallback = "Please try again.") =>
    IS_DEVELOPMENT && message ? message : fallback;

  const resolveLoginEmail = (identifier: string) => {
    const normalizedIdentifier = identifier.trim().toLowerCase();
    if (normalizedIdentifier.includes("@")) {
      if (!isSupportedUniversityEmail(normalizedIdentifier)) throw new Error("Please use your university email address.");
      return normalizedIdentifier;
    }

    throw new Error("Please use your university email address.");
  };

  const handleLookup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const identifier = email.trim();
    if (!isSupportedUniversityEmail(identifier)) {
      setError("Please use your university email address.");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");
    try {
      const normalizedEmail = resolveLoginEmail(identifier);
      const res = await fetch("/api/auth/lookup-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });
      const payload = (await res.json().catch(() => null)) as
        | { exists?: boolean; providers?: string[]; error?: string }
        | null;

      if (!res.ok) {
        throw new Error(getSafeDetails(payload?.error, "Could not verify this email right now."));
      }

      setResolvedEmail(normalizedEmail);
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      setFullName("");
      setStep(payload?.exists ? "signin" : "signup");
    } catch (error) {
      const err = error as AuthError;
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailPasswordAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = fullName.trim();

    if (isSignup && trimmedName.length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (isSignup && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (isSignup && !isStrongPassword(password)) {
      setError(formatPasswordRequirementError(password));
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");
    try {
      const normalizedEmail = resolvedEmail || resolveLoginEmail(email);
      const authFn = isSignup ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
      const result = await authFn(auth, normalizedEmail, password);

      if (isSignup && trimmedName && result.user.displayName !== trimmedName) {
        await updateProfile(result.user, { displayName: trimmedName });
      }

      if (!result.user.emailVerified && !EMAIL_VERIFICATION_BYPASS.has(normalizedEmail)) {
        await sendEmailVerification(result.user, {
          url: `${window.location.origin}/auth`,
        });
        await auth.signOut();
        setPassword("");
        resetFlow();
        router.replace("/auth");
        setNotice("Verification link sent. Verify your university email, then sign in.");
        return;
      }

      const idToken = await result.user.getIdToken(true);
      const payload = await syncWithBackend(idToken, {
        fullName: trimmedName || result.user.displayName,
        avatarUrl: result.user.photoURL,
      });
      setDevSessionCookie(payload?.uid);
      router.push("/browse");
    } catch (error) {
      const err = error as AuthError;
      if (err.code === "auth/multi-factor-auth-required") {
        try {
          await startMfaFlow(err);
        } catch (mfaErr) {
          setError(`Failed to start 2FA: ${getSafeDetails((mfaErr as Error).message, "Please try again.")}`);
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
      const payload = await syncWithBackend(idToken, { fullName: result.user.displayName, avatarUrl: result.user.photoURL });
      setDevSessionCookie(payload?.uid);
      router.push("/browse");
    } catch (error) {
      const err = error as AuthError;
      if (err.code === "auth/multi-factor-auth-required") {
        try {
          await startMfaFlow(err);
        } catch (mfaErr) {
          setError(`Failed to start 2FA: ${getSafeDetails((mfaErr as Error).message, "Please try again.")}`);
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
      const payload = await syncWithBackend(idToken, { fullName: result.user.displayName, avatarUrl: result.user.photoURL });
      setDevSessionCookie(payload?.uid);
      router.push("/browse");
    } catch {
      setError("Invalid code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={formConfig.title} subtitle={formConfig.subtitle}>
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
          <form onSubmit={isLookup ? handleLookup : handleEmailPasswordAuth} className="space-y-4">
            {formConfig.showFullName && (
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
              <Label htmlFor="email">{formConfig.emailLabel}</Label>
              <Input
                id="email"
                type={formConfig.emailType}
                autoComplete={formConfig.emailAutoComplete}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={loading}
                className="h-12 rounded-2xl border-slate-200 bg-white px-4"
                placeholder={formConfig.emailPlaceholder}
                readOnly={!isLookup}
              />
            </div>
            {!isLookup ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={formConfig.passwordAutoComplete}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      disabled={loading}
                      className="h-12 rounded-2xl border-slate-200 bg-white px-4 pr-12"
                      placeholder={isSignup ? "Create a strong password" : "Minimum 6 characters"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      disabled={loading}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                {isSignup ? (
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Re-enter password</Label>
                    <div className="relative">
                      <Input
                        id="confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        disabled={loading}
                        className="h-12 rounded-2xl border-slate-200 bg-white px-4 pr-12"
                        placeholder="Re-enter your password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((current) => !current)}
                        disabled={loading}
                        aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                        className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <p className="text-xs text-slate-500">Password must include at least 8 characters, one uppercase letter, one lowercase letter, one number, and one symbol.</p>
                  </div>
                ) : null}
                <Button type="submit" disabled={loading} className="h-12 w-full rounded-2xl bg-slate-950 font-semibold text-white hover:bg-slate-800">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : formConfig.submitLabel}
                </Button>
                <button
                  type="button"
                  onClick={resetFlow}
                  className="w-full text-sm text-slate-500 hover:text-slate-950"
                >
                  Change email
                </button>
              </>
            ) : (
              <>
                <Button type="submit" disabled={loading} className="h-12 w-full rounded-2xl bg-slate-950 font-semibold text-white hover:bg-slate-800">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : formConfig.submitLabel}
                </Button>

                {formConfig.showGoogle ? (
                  <>
                    <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
                      <span className="h-px flex-1 bg-slate-200" />
                      or
                      <span className="h-px flex-1 bg-slate-200" />
                    </div>

                    <Button onClick={handleGoogleAuth} disabled={loading} variant="outline" className="h-14 w-full justify-start gap-3 rounded-2xl border-slate-200 bg-white text-slate-950 hover:bg-slate-50">
                      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : GOOGLE_ICON}
                      Continue with Google
                    </Button>

                    <p className="text-center text-sm text-slate-500">
                      Trouble signing in?{" "}
                      <a
                        href={`mailto:${SUPPORT_EMAIL}?subject=FlatMate%20Required%20sign-in%20help`}
                        className="font-semibold text-slate-950 hover:underline"
                      >
                        Contact us
                      </a>
                    </p>
                  </>
                ) : null}
              </>
            )}
          </form>
        </div>
      )}

      <div id="recaptcha-container" />
    </AuthShell>
  );
}
