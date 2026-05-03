"use client";

import { useState, useRef } from "react";
import {
  GoogleAuthProvider,
  signInWithPopup,
  RecaptchaVerifier,
  getMultiFactorResolver,
  PhoneAuthProvider,
  PhoneMultiFactorGenerator,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";
import { ShieldCheck, AlertCircle, Loader2, GraduationCap, Users, Home, LogIn } from "lucide-react";

const GOOGLE_ICON = (
  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // MFA state
  const [showMfa, setShowMfa] = useState(false);
  const [mfaOtp, setMfaOtp] = useState("");
  const [mfaVerificationId, setMfaVerificationId] = useState("");
  const [mfaResolver, setMfaResolver] = useState<any>(null);
  const recaptchaVerifier = useRef<RecaptchaVerifier | null>(null);

  const initRecaptcha = () => {
    if (recaptchaVerifier.current) {
      try { recaptchaVerifier.current.clear(); } catch {/* ignore */}
      recaptchaVerifier.current = null;
    }
    const container = document.getElementById("recaptcha-container");
    if (!container) return;
    recaptchaVerifier.current = new RecaptchaVerifier(auth, container, { size: "invisible" });
  };

  const syncWithBackend = async (idToken: string, profileData?: any) => {
    await fetch("/api/auth/verify-firebase-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, profileData }),
    });
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError("");
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ hd: "nirmauni.ac.in" });
      const result = await signInWithPopup(auth, provider);

      if (!result.user.email?.endsWith("@nirmauni.ac.in")) {
        await auth.signOut();
        setError("Only @nirmauni.ac.in Google accounts are allowed.");
        return;
      }

      const idToken = await result.user.getIdToken();
      await syncWithBackend(idToken, {
        fullName: result.user.displayName,
        avatarUrl: result.user.photoURL,
      });
      router.push("/dashboard");
    } catch (err: any) {
      if (err.code === "auth/multi-factor-auth-required") {
        try {
          const resolver = getMultiFactorResolver(auth, err);
          setMfaResolver(resolver);
          initRecaptcha();
          const phoneAuthProvider = new PhoneAuthProvider(auth);
          const verificationId = await phoneAuthProvider.verifyPhoneNumber(
            { multiFactorHint: resolver.hints[0], session: resolver.session },
            recaptchaVerifier.current!
          );
          setMfaVerificationId(verificationId);
          setShowMfa(true);
        } catch (mfaErr: any) {
          setError("Failed to start 2FA: " + mfaErr.message);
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
      await syncWithBackend(idToken, {
        fullName: result.user.displayName,
        avatarUrl: result.user.photoURL,
      });
      router.push("/dashboard");
    } catch {
      setError("Invalid code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
      {/* Left panel — branding */}
      <div className="hidden lg:flex flex-col justify-center px-16 flex-1 text-white space-y-10">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-blue-500/20 backdrop-blur-sm border border-blue-400/30 rounded-2xl p-3">
              <Home className="h-7 w-7 text-blue-300" />
            </div>
            <span className="text-2xl font-black tracking-tight">FlatMate</span>
          </div>
          <h1 className="text-5xl font-black leading-tight mb-4">
            Welcome back to<br />
            <span className="text-blue-400">your community</span>
          </h1>
          <p className="text-slate-400 text-lg leading-relaxed max-w-md">
            Sign in with your Nirma University Google account to browse listings and connect with flatmates.
          </p>
        </div>

        <div className="space-y-4">
          {[
            { icon: ShieldCheck, text: "Verified Nirma students only" },
            { icon: Users, text: "Hundreds of active listings" },
            { icon: GraduationCap, text: "Exclusive to @nirmauni.ac.in accounts" },
          ].map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-3">
              <div className="bg-blue-500/20 rounded-xl p-2">
                <Icon className="h-4 w-4 text-blue-400" />
              </div>
              <span className="text-slate-300 font-medium">{text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — card */}
      <div className="flex flex-1 items-center justify-center p-6">
        <Card className="w-full max-w-md border-white/10 bg-white/5 backdrop-blur-xl shadow-2xl">
          <CardContent className="p-8 space-y-8">
            {/* Header */}
            <div className="text-center space-y-2">
              <div className="lg:hidden flex items-center justify-center gap-2 mb-4">
                <Home className="h-6 w-6 text-blue-400" />
                <span className="text-xl font-black text-white">FlatMate</span>
              </div>
              <div className="mx-auto w-14 h-14 rounded-2xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center mb-4">
                <LogIn className="h-6 w-6 text-blue-300" />
              </div>
              <h2 className="text-2xl font-bold text-white">
                {showMfa ? "Two-Factor Verification" : "Sign in to FlatMate"}
              </h2>
              <p className="text-slate-400 text-sm">
                {showMfa
                  ? "Enter the 6-digit code sent to your registered phone"
                  : "Use your Nirma University Google account"}
              </p>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-sm">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                {error}
              </div>
            )}

            {showMfa ? (
              <div className="space-y-6">
                <div className="flex justify-center">
                  <InputOTP maxLength={6} value={mfaOtp} onChange={setMfaOtp}>
                    <InputOTPGroup>
                      <InputOTPSlot index={0} className="bg-white/10 border-white/20 text-white" />
                      <InputOTPSlot index={1} className="bg-white/10 border-white/20 text-white" />
                      <InputOTPSlot index={2} className="bg-white/10 border-white/20 text-white" />
                    </InputOTPGroup>
                    <InputOTPSeparator className="text-slate-500" />
                    <InputOTPGroup>
                      <InputOTPSlot index={3} className="bg-white/10 border-white/20 text-white" />
                      <InputOTPSlot index={4} className="bg-white/10 border-white/20 text-white" />
                      <InputOTPSlot index={5} className="bg-white/10 border-white/20 text-white" />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
                <Button
                  onClick={handleMfaVerify}
                  disabled={loading || mfaOtp.length !== 6}
                  className="w-full h-12 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold text-white"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify & Sign In"}
                </Button>
                <button
                  onClick={() => { setShowMfa(false); setMfaOtp(""); setError(""); }}
                  className="w-full text-sm text-slate-400 hover:text-slate-300"
                >
                  ← Back
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <Button
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  variant="outline"
                  className="w-full h-14 bg-white hover:bg-slate-50 text-slate-800 border-none rounded-2xl font-bold text-base shadow-xl gap-3 transition-all hover:scale-[1.01]"
                >
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : GOOGLE_ICON}
                  Continue with Google
                </Button>

                <p className="text-center text-xs text-slate-500 leading-relaxed px-4">
                  Only <span className="text-blue-400 font-semibold">@nirmauni.ac.in</span> Google accounts are accepted.
                </p>
              </div>
            )}

            <p className="text-center text-sm text-slate-500">
              New here?{" "}
              <button
                onClick={() => router.push("/signup")}
                className="text-blue-400 hover:text-blue-300 font-semibold underline-offset-2 hover:underline"
              >
                Create an account
              </button>
            </p>
          </CardContent>
        </Card>
      </div>

      <div id="recaptcha-container" />
    </div>
  );
}
