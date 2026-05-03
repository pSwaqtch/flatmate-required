"use client";

import React, { useState, useRef } from "react";
import { 
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult
} from "firebase/auth";
import { auth } from "@/lib/firebase";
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
import { Phone, CheckCircle2, Loader2 } from "lucide-react";

interface PhoneVerificationDialogProps {
  onSuccess: (phoneNumber: string) => Promise<void>;
  initialPhoneNumber?: string;
  trigger?: React.ReactNode;
}

export function PhoneVerificationDialog({ onSuccess, initialPhoneNumber = "", trigger }: PhoneVerificationDialogProps) {
  const [phoneNumber, setPhoneNumber] = useState(initialPhoneNumber);
  const [otp, setOtp] = useState("");
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  
  const recaptchaWrapperRef = useRef<HTMLDivElement>(null);
  const recaptchaVerifier = useRef<RecaptchaVerifier | null>(null);

  const initRecaptcha = () => {
    if (!recaptchaVerifier.current && recaptchaWrapperRef.current) {
      recaptchaVerifier.current = new RecaptchaVerifier(auth, recaptchaWrapperRef.current, {
        size: "invisible",
      });
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      initRecaptcha();
      const formattedPhone = phoneNumber.startsWith("+") ? phoneNumber : `+91${phoneNumber}`;
      const result = await signInWithPhoneNumber(auth, formattedPhone, recaptchaVerifier.current!);
      setConfirmationResult(result);
      setShowOtpInput(true);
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
      if (result.user.phoneNumber) {
        await onSuccess(result.user.phoneNumber);
        setIsOpen(false);
      }
    } catch (err: any) {
      setError("Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger 
        render={
          (trigger as any) || (
            <Button variant="outline" size="sm" className="rounded-xl gap-2 font-bold text-blue-600 border-blue-200">
              <Phone className="h-4 w-4" /> Verify Phone
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-md rounded-[32px] border-none shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-slate-900">Phone Verification</DialogTitle>
          <DialogDescription>
            {showOtpInput ? `Enter the 6-digit code sent to ${phoneNumber}` : "We'll send a verification code to your phone number"}
          </DialogDescription>
        </DialogHeader>

        {!showOtpInput ? (
          <form onSubmit={handleSendOtp} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">+91</span>
                <Input
                  type="tel"
                  placeholder="94298 56124"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  required
                  className="h-12 pl-12 rounded-xl focus-visible:ring-blue-600"
                />
              </div>
            </div>
            <div ref={recaptchaWrapperRef} />
            <Button type="submit" className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold" disabled={loading}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : "Send Code"}
            </Button>
          </form>
        ) : (
          <div className="space-y-6 flex flex-col items-center py-4">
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

            {error && <p className="text-sm text-red-500 font-medium">{error}</p>}

            <div className="flex flex-col w-full gap-2">
              <Button onClick={handleVerifyOtp} className="w-full h-12 bg-blue-600 hover:bg-blue-700 rounded-xl font-bold" disabled={loading || otp.length !== 6}>
                {loading ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : "Verify OTP"}
              </Button>
              <Button variant="ghost" onClick={() => setShowOtpInput(false)} className="w-full rounded-xl" disabled={loading}>
                Change number
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
