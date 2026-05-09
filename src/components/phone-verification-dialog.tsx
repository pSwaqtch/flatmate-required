"use client";

import React, { useState, useRef } from "react";
import { 
  linkWithCredential,
  PhoneAuthProvider,
  RecaptchaVerifier,
  updatePhoneNumber,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from "@/components/ui/input-otp";
import { Phone, Loader2 } from "lucide-react";

interface PhoneVerificationDialogProps {
  onSuccess: (phoneNumber: string, idToken: string) => Promise<void>;
  initialPhoneNumber?: string;
  trigger?: React.ReactElement;
}

function stripCountryCode(value: string) {
  const trimmed = value.trim().replace(/\s+/g, "");
  if (trimmed.startsWith("+91")) return trimmed.slice(3).replace(/^0+/, "");
  if (trimmed.startsWith("+")) return trimmed.replace(/^\+\d{1,3}/, "").replace(/^0+/, "");
  return trimmed.replace(/^0+/, "");
}

function getFirebaseErrorMessage(error: unknown, fallback: string) {
  const code = (error as { code?: string } | null)?.code;
  if (!code) {
    return error instanceof Error && error.message ? error.message : fallback;
  }

  if (code === "auth/invalid-phone-number") return "Please enter a valid phone number.";
  if (code === "auth/quota-exceeded") return "OTP sending is temporarily limited. Try again later.";
  if (code === "auth/too-many-requests") return "Too many attempts. Please wait and try again.";
  if (code === "auth/captcha-check-failed") {
    return "reCAPTCHA verification failed. Try refreshing the page, or disable any ad blockers and try again.";
  }
  if (code === "auth/code-expired") return "The code expired. Request a new OTP.";
  if (code === "auth/invalid-verification-code") return "The OTP is invalid. Try again.";
  if (code === "auth/credential-already-in-use") return "This phone number is already linked to another account.";
  return error instanceof Error && error.message ? error.message : fallback;
}

export function PhoneVerificationDialog({ onSuccess, initialPhoneNumber = "", trigger }: PhoneVerificationDialogProps) {
  const { user } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState(stripCountryCode(initialPhoneNumber));
  const [otp, setOtp] = useState("");
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [verificationId, setVerificationId] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  
  const recaptchaWrapperRef = useRef<HTMLDivElement>(null);
  const recaptchaVerifier = useRef<RecaptchaVerifier | null>(null);

  const formatPhoneNumber = (value: string) => {
    const trimmed = value.trim().replace(/\s+/g, "");
    if (trimmed.startsWith("+")) return trimmed;
    return `+91${trimmed.replace(/^0+/, "")}`;
  };

  const resetRecaptcha = () => {
    if (recaptchaVerifier.current) {
      recaptchaVerifier.current.clear();
      recaptchaVerifier.current = null;
    }
  };

  const initRecaptcha = async () => {
    if (!recaptchaVerifier.current && recaptchaWrapperRef.current) {
      recaptchaVerifier.current = new RecaptchaVerifier(auth, recaptchaWrapperRef.current, {
        size: "invisible",
      });
    }

    if (recaptchaVerifier.current) {
      await recaptchaVerifier.current.render();
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (!user) {
        setError("Sign in again before verifying your phone.");
        return;
      }
      if (!phoneNumber.trim()) {
        setError("Enter your phone number first.");
        return;
      }
      await initRecaptcha();
      const formattedPhone = formatPhoneNumber(phoneNumber);
      const phoneProvider = new PhoneAuthProvider(auth);
      const nextVerificationId = await phoneProvider.verifyPhoneNumber(formattedPhone, recaptchaVerifier.current!);
      setPhoneNumber(formattedPhone);
      setVerificationId(nextVerificationId);
      setNotice(`OTP sent to ${formattedPhone}.`);
      setShowOtpInput(true);
    } catch (err) {
      setError(getFirebaseErrorMessage(err, "Could not send verification code."));
      setNotice("");
      resetRecaptcha();
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!verificationId || !user) return;
    setLoading(true);
    setError("");
    try {
      const credential = PhoneAuthProvider.credential(verificationId, otp);
      try {
        await linkWithCredential(user, credential);
      } catch (linkError) {
        const code = (linkError as { code?: string }).code;
        if (code === "auth/provider-already-linked") {
          await updatePhoneNumber(user, credential);
        } else {
          throw linkError;
        }
      }

      const idToken = await user.getIdToken(true);
      await onSuccess(user.phoneNumber || phoneNumber, idToken);
      setIsOpen(false);
      setShowOtpInput(false);
      setOtp("");
      setVerificationId("");
      setNotice("");
    } catch (err) {
      setError(getFirebaseErrorMessage(err, "Invalid OTP. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) {
          setPhoneNumber(stripCountryCode(initialPhoneNumber));
          setOtp("");
          setError("");
          setNotice("");
          setShowOtpInput(false);
          setVerificationId("");
        }
      }}
    >
      <DialogTrigger 
        render={
          trigger || (
            <Button variant="outline" size="sm" className="rounded-full gap-2 border-slate-200 px-4 font-semibold text-slate-700 hover:bg-slate-50">
              <Phone className="h-4 w-4" /> Verify Phone
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-lg overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-0 shadow-[0_25px_80px_rgba(15,23,42,0.18)]">
        <div className="border-b border-slate-100 bg-[linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.98))] px-6 py-5 sm:px-7">
          <DialogHeader className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                {showOtpInput ? "Step 2" : "Step 1"}
              </span>
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                {showOtpInput ? "Code" : "Phone"}
              </span>
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-2xl font-semibold tracking-tight text-slate-950">
                Phone verification
              </DialogTitle>
              <DialogDescription className="max-w-md text-sm leading-6 text-slate-500">
                {showOtpInput
                  ? `Enter the 6-digit code sent to ${phoneNumber}.`
                  : "We’ll send a verification code to your phone number."}
              </DialogDescription>
            </div>
          </DialogHeader>
        </div>

        <div className="space-y-5 px-6 py-6 sm:px-7">
          {notice ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              {notice}
            </div>
          ) : null}

          {!showOtpInput ? (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Phone number</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-400">+91</span>
                  <Input
                    type="tel"
                    placeholder="00000 00000"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="h-12 rounded-2xl border-slate-200 bg-white pl-12 text-sm"
                  />
                </div>
              </div>
              <div ref={recaptchaWrapperRef} />
              <Button
                type="submit"
                className="h-12 w-full rounded-2xl bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800"
                disabled={loading}
              >
                {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : "Send code"}
              </Button>
            </form>
          ) : (
            <div className="space-y-5">
            <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Verification code</Label>
                <div className="flex justify-center rounded-[1.5rem] border border-slate-200 bg-slate-50 px-4 py-5">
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
                </div>
              </div>

              {error ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {error}
                </div>
              ) : null}

              <div className="flex flex-col gap-2">
                <Button
                  onClick={handleVerifyOtp}
                  className="h-12 w-full rounded-2xl bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800"
                  disabled={loading || otp.length !== 6}
                >
                  {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : "Verify code"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowOtpInput(false)}
                  className="h-12 w-full rounded-2xl border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  disabled={loading}
                >
                  Change number
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
