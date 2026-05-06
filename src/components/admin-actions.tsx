"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Loader2, Shield, ShieldOff, Trash2, EyeOff, Eye } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";

type AdminActionButtonProps = {
  endpoint: string;
  method?: "PATCH" | "DELETE";
  body?: Record<string, unknown>;
  confirmMessage?: string;
  label: string;
  icon: "ban" | "shield" | "shield-off" | "trash" | "hide" | "show";
  danger?: boolean;
};

const icons = {
  ban: Ban,
  shield: Shield,
  "shield-off": ShieldOff,
  trash: Trash2,
  hide: EyeOff,
  show: Eye,
};

export function AdminActionButton({
  endpoint,
  method = "PATCH",
  body,
  confirmMessage,
  label,
  icon,
  danger = false,
}: AdminActionButtonProps) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  const Icon = icons[icon];

  const runAction = async () => {
    if (!user || busy) return;
    if (confirmMessage && !window.confirm(confirmMessage)) return;

    setBusy(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(endpoint, {
        method,
        headers: {
          ...(body ? { "Content-Type": "application/json" } : {}),
          Authorization: `Bearer ${idToken}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        toast.error(data?.error || "Admin action failed");
        return;
      }

      toast.success("Updated");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={runAction}
      disabled={busy || loading}
      className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold transition-colors disabled:opacity-60 ${
        danger
          ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
      }`}
    >
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Icon className="h-3.5 w-3.5" />}
      {label}
    </button>
  );
}
