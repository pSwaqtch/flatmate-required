"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  signInWithEmailAndPassword, 
  GoogleAuthProvider, 
  signInWithPopup, 
  sendSignInLinkToEmail, 
  isSignInWithEmailLink, 
  signInWithEmailLink,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  getMultiFactorResolver,
  PhoneAuthProvider,
  PhoneMultiFactorGenerator,
  MultiFactorResolver,
  MultiFactorInfo
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from "@/components/ui/input-otp";
import { Mail, LogIn, Phone, ArrowRight, CheckCircle2 } from "lucide-react";

export default function LoginPage() {
  // Common state
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const router = useRouter();

  // Email state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [usePassword, setUsePassword] = useState(true);

  // Phone state
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const recaptchaVerifier = useRef<RecaptchaVerifier | null>(null);

  // MFA state
  const [mfaResolver, setMfaResolver] = useState<MultiFactorResolver | null>(null);
  const [mfaVerificationId, setMfaVerificationId] = useState("");
  const [mfaOtp, setMfaOtp] = useState("");
  const [showMfaOtpInput, setShowMfaOtpInput] = useState(false);
  const [mfaHint, setMfaHint] = useState<MultiFactorInfo | null>(null);

  // Handle Email Link Sign-in on mount
  useEffect(() => {
    if (isSignInWithEmailLink(auth, window.location.href)) {
      let emailForLink = window.localStorage.getItem("emailForSignIn");
      if (!emailForLink) {
        emailForLink = window.prompt("Please provide your email for confirmation");
      }
      if (emailForLink) {
        setLoading(true);
        signInWithEmailLink(auth, emailForLink, window.location.href)
          .then(async (result) => {
            window.localStorage.removeItem("emailForSignIn");
            const idToken = await result.user.getIdToken();
            await syncWithBackend(idToken);
            router.push("/dashboard");
          })
          .catch((err) => setError(err.message))
          .finally(() => setLoading(false));
      }
    }
  }, [router]);

  const syncWithBackend = async (idToken: string, profileData?: any) => {
    const res = await fetch("/api/auth/verify-firebase-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, profileData }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Failed to sync with server");
    }
    return res;
  };

  const handleEmailAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      if (!email.endsWith("@nirmauni.ac.in")) {
        throw new Error("Only Nirma University emails are allowed.");
      }

      if (usePassword) {
        const result = await signInWithEmailAndPassword(auth, email, password);
        const idToken = await result.user.getIdToken();
        await syncWithBackend(idToken);
        router.push("/dashboard");
      } else {
        const actionCodeSettings = {
          url: window.location.origin + "/login",
          handleCodeInApp: true,
        };
        await sendSignInLinkToEmail(auth, email, actionCodeSettings);
        window.localStorage.setItem("emailForSignIn", email);
        setSuccess("Sign-in link sent to your email!");
      }
    } catch (err: any) {
      if (err.code === "auth/multi-factor-auth-required") {
        try {
          const resolver = getMultiFactorResolver(auth, err);
          setMfaResolver(resolver);
          
          const phoneHint = resolver.hints[0];
          setMfaHint(phoneHint);
          
          initRecaptcha();
          const phoneAuthProvider = new PhoneAuthProvider(auth);
          const verificationId = await phoneAuthProvider.verifyPhoneNumber({
            multiFactorHint: phoneHint,
            session: resolver.session
          }, recaptchaVerifier.current!);
          
          setMfaVerificationId(verificationId);
          setShowMfaOtpInput(true);
          setSuccess(`2FA code sent to your registered phone number.`);
          return;
        } catch (mfaErr: any) {
          setError("Failed to initiate 2FA: " + mfaErr.message);
          return;
        }
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const initRecaptcha = () => {
    // Always clear any previous verifier — stale tokens cause MALFORMED errors
    if (recaptchaVerifier.current) {
      try { recaptchaVerifier.current.clear(); } catch {/* ignore */}
      recaptchaVerifier.current = null;
    }
    // Use the always-mounted persistent container, not a ref inside conditional JSX
    const container = document.getElementById("recaptcha-container");
    if (!container) return;
    recaptchaVerifier.current = new RecaptchaVerifier(auth, container, {
      size: "invisible",
    });
  };

  const handlePhoneSignOut = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      initRecaptcha();
      const formattedPhone = phoneNumber.startsWith("+") ? phoneNumber : `+91${phoneNumber}`;
      const result = await signInWithPhoneNumber(auth, formattedPhone, recaptchaVerifier.current!);
      setConfirmationResult(result);
      setShowOtpInput(true);
      setSuccess("OTP sent to your phone!");
    } catch (err: any) {
      setError(err.message);
      if (recaptchaVerifier.current) {
        recaptchaVerifier.current.clear();
        recaptchaVerifier.current = null;
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!confirmationResult) return;
    setLoading(true);
    setError("");
    try {
      const result = await confirmationResult.confirm(otp);
      const idToken = await result.user.getIdToken();
      await syncWithBackend(idToken, { phoneVerified: true, phone: result.user.phoneNumber });
      router.push("/dashboard");
    } catch (err: any) {
      setError("Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError("");
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      if (!result.user.email?.endsWith("@nirmauni.ac.in")) {
        await auth.signOut();
        throw new Error("Only Nirma University emails are allowed.");
      }
      const idToken = await result.user.getIdToken();
      await syncWithBackend(idToken, { 
        fullName: result.user.displayName,
        avatarUrl: result.user.photoURL 
      });
      console.log("Sync with backend successful");
      router.push("/dashboard");
    } catch (err: any) {
      if (err.code === "auth/multi-factor-auth-required") {
        try {
          const resolver = getMultiFactorResolver(auth, err);
          setMfaResolver(resolver);
          
          const phoneHint = resolver.hints[0];
          setMfaHint(phoneHint);
          
          initRecaptcha();
          const phoneAuthProvider = new PhoneAuthProvider(auth);
          const verificationId = await phoneAuthProvider.verifyPhoneNumber({
            multiFactorHint: phoneHint,
            session: resolver.session
          }, recaptchaVerifier.current!);
          
          setMfaVerificationId(verificationId);
          setShowMfaOtpInput(true);
          setSuccess(`2FA code sent to your registered phone number.`);
          return;
        } catch (mfaErr: any) {
          setError("Failed to initiate 2FA: " + mfaErr.message);
          return;
        }
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyMfaOtp = async () => {
    if (!mfaResolver || !mfaVerificationId) return;
    setLoading(true);
    setError("");
    try {
      const cred = PhoneAuthProvider.credential(mfaVerificationId, mfaOtp);
      const multiFactorAssertion = PhoneMultiFactorGenerator.assertion(cred);
      const userCredential = await mfaResolver.resolveSignIn(multiFactorAssertion);
      
      if (!userCredential.user.email?.endsWith("@nirmauni.ac.in")) {
        await auth.signOut();
        throw new Error("Only Nirma University emails are allowed.");
      }

      const idToken = await userCredential.user.getIdToken();
      await syncWithBackend(idToken, { 
        fullName: userCredential.user.displayName,
        avatarUrl: userCredential.user.photoURL 
      });
      router.push("/dashboard");
    } catch (err: any) {
      setError("Invalid 2FA code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-400 to-blue-800 p-4">
      <Card className="w-full max-w-md border-none bg-white/95 shadow-2xl backdrop-blur-md overflow-hidden">
        <CardHeader className="space-y-1 text-center bg-white/50 border-b border-slate-100 pb-8">
          <CardTitle className="text-3xl font-bold tracking-tight text-blue-900">Welcome Back</CardTitle>
          <CardDescription className="text-slate-600">
            Access the Nirma University flatmate community
          </CardDescription>
        </CardHeader>
        
        <CardContent className="pt-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-sm font-bold border border-red-100 flex items-start gap-3">
              <span className="shrink-0 text-lg">⚠️</span>
              {error}
            </div>
          )}
          {success && (
            <div className="mb-6 p-4 bg-green-50 text-green-700 rounded-2xl text-sm font-bold border border-green-100 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              {success}
            </div>
          )}

          {showMfaOtpInput ? (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              <div className="text-center space-y-2">
                <h3 className="text-xl font-bold text-slate-900">Two-Factor Authentication</h3>
                <p className="text-sm font-medium text-slate-500">
                  Enter the 6-digit code sent to your phone number ending in {mfaHint?.displayName || mfaHint?.factorId}.
                </p>
              </div>

              <div className="flex justify-center py-4">
                <InputOTP maxLength={6} value={mfaOtp} onChange={setMfaOtp} onComplete={handleVerifyMfaOtp}>
                  <InputOTPGroup>
                    <InputOTPSlot index={0} className="h-14 w-12 text-xl font-bold rounded-xl border-slate-200" />
                    <InputOTPSlot index={1} className="h-14 w-12 text-xl font-bold rounded-xl border-slate-200" />
                    <InputOTPSlot index={2} className="h-14 w-12 text-xl font-bold rounded-xl border-slate-200" />
                  </InputOTPGroup>
                  <InputOTPSeparator />
                  <InputOTPGroup>
                    <InputOTPSlot index={3} className="h-14 w-12 text-xl font-bold rounded-xl border-slate-200" />
                    <InputOTPSlot index={4} className="h-14 w-12 text-xl font-bold rounded-xl border-slate-200" />
                    <InputOTPSlot index={5} className="h-14 w-12 text-xl font-bold rounded-xl border-slate-200" />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <Button 
                onClick={handleVerifyMfaOtp} 
                disabled={loading || mfaOtp.length !== 6} 
                className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-lg shadow-xl shadow-blue-200 transition-all hover:scale-[1.02]"
              >
                {loading ? "Verifying..." : "Verify & Login"}
              </Button>
              
              <Button 
                variant="ghost" 
                onClick={() => {
                  setShowMfaOtpInput(false);
                  setMfaOtp("");
                  setMfaResolver(null);
                  setError("");
                }}
                className="w-full text-slate-500 hover:text-slate-700"
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Tabs defaultValue="email" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-8 bg-slate-100/50 p-1 rounded-xl">
              <TabsTrigger value="email" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all">
                <Mail className="h-4 w-4 mr-2" />
                Email
              </TabsTrigger>
              <TabsTrigger value="phone" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all">
                <Phone className="h-4 w-4 mr-2" />
                Phone
              </TabsTrigger>
            </TabsList>

            <TabsContent value="email" className="space-y-4">
              <form onSubmit={handleEmailAction} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Nirma Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@nirmauni.ac.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-11 rounded-xl focus-visible:ring-blue-500"
                  />
                </div>
                
                {usePassword && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      <Button 
                        variant="link" 
                        className="h-auto p-0 text-xs text-blue-600 hover:text-blue-800" 
                        type="button"
                        onClick={() => setUsePassword(false)}
                      >
                        Use magic link instead?
                      </Button>
                    </div>
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="h-11 rounded-xl focus-visible:ring-blue-500"
                    />
                  </div>
                )}

                {!usePassword && (
                  <div className="flex justify-end">
                    <Button 
                      variant="link" 
                      className="h-auto p-0 text-xs text-blue-600 hover:text-blue-800" 
                      type="button"
                      onClick={() => setUsePassword(true)}
                    >
                      Back to password login
                    </Button>
                  </div>
                )}

                <Button type="submit" className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-lg shadow-blue-100" disabled={loading}>
                  {loading ? "Processing..." : (usePassword ? "Sign In" : "Send Magic Link")}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="phone" className="space-y-4">
              {!showOtpInput ? (
                <form onSubmit={handlePhoneSignOut} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">+91</span>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="94298 56124"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        required
                        className="h-11 pl-12 rounded-xl focus-visible:ring-blue-500"
                      />
                    </div>
                  </div>
                  
                  <Button type="submit" className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-lg shadow-blue-100" disabled={loading}>
                    {loading ? "Sending OTP..." : "Send Verification Code"}
                  </Button>
                </form>
              ) : (
                <div className="space-y-6 flex flex-col items-center py-4">
                  <div className="text-center space-y-2">
                    <Label className="text-lg font-semibold">Enter Verification Code</Label>
                    <p className="text-sm text-slate-500">Sent to +91 {phoneNumber}</p>
                  </div>
                  
                  <InputOTP 
                    maxLength={6} 
                    value={otp} 
                    onChange={setOtp}
                    onComplete={handleVerifyOtp}
                  >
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

                  <div className="flex flex-col w-full gap-2 pt-4">
                    <Button onClick={handleVerifyOtp} className="w-full h-11 bg-blue-600 hover:bg-blue-700 rounded-xl" disabled={loading || otp.length !== 6}>
                      {loading ? "Verifying..." : "Verify & Sign In"}
                    </Button>
                    <Button variant="ghost" onClick={() => setShowOtpInput(false)} className="w-full" disabled={loading}>
                      Change phone number
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
          )}

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-slate-400 font-medium">Or continue with</span>
            </div>
          </div>

          <Button variant="outline" onClick={handleGoogleLogin} disabled={loading} className="w-full h-11 rounded-xl hover:bg-slate-50 transition-colors border-slate-200">
            <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-1 .67-2.28 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Google Account
          </Button>
        </CardContent>
        
        <CardFooter className="flex flex-wrap items-center justify-center gap-1 text-sm text-slate-500 py-6 border-t border-slate-50">
          <span>Don't have an account?</span>
          <Button variant="link" className="h-auto p-0 text-blue-600 hover:text-blue-800 font-semibold" onClick={() => router.push("/signup")}>
            Sign up now
          </Button>
        </CardFooter>
      </Card>
      <div id="recaptcha-container" />
    </div>
  );
}
