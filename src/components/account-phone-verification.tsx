"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Phone, ShieldCheck } from "lucide-react";
import { PhoneVerificationDialog } from "@/components/phone-verification-dialog";
import { Button } from "@/components/ui/button";

type AccountPhoneVerificationProps = {
  initialPhoneNumber?: string | null;
  phoneVerified: boolean;
};

export function AccountPhoneVerification({ initialPhoneNumber, phoneVerified }: AccountPhoneVerificationProps) {
  const router = useRouter();
  const [verified, setVerified] = useState(phoneVerified);
  const [phone, setPhone] = useState(initialPhoneNumber || "");

  const saveVerifiedPhone = async (phoneNumber: string, idToken: string) => {
    const res = await fetch("/api/profile/phone", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ phone: phoneNumber }),
    });

    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as { error?: string; message?: string } | null;
      throw new Error(payload?.message || payload?.error || "Could not save verified phone.");
    }

    const updated = (await res.json()) as { phone?: string; phone_verified?: boolean };
    setPhone(updated.phone || phoneNumber);
    setVerified(Boolean(updated.phone_verified));
    router.refresh();
  };

  return (
    <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${verified ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
            {verified ? <ShieldCheck className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-950">Phone verification</h2>
            <p className="mt-1 text-sm text-slate-500">
              {verified ? `Verified${phone ? `: ${phone}` : ""}` : "Verify your phone number before posting listings."}
            </p>
          </div>
        </div>

        <PhoneVerificationDialog
          initialPhoneNumber={phone}
          onSuccess={saveVerifiedPhone}
          trigger={
            <Button variant={verified ? "outline" : "default"} size="sm" className="h-9 rounded-full px-4 text-xs font-semibold">
              {verified ? "Change phone" : "Verify phone"}
            </Button>
          }
        />
      </div>
    </section>
  );
}
