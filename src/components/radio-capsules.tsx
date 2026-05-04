import type { LucideIcon } from "lucide-react";

interface Option {
  value: string;
  label: string;
  emoji?: string;
  icon?: LucideIcon;
}

interface RadioCapsulesProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function RadioCapsules({ options, value, onChange, className = "" }: RadioCapsulesProps) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((opt) => {
        const selected = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`inline-flex min-h-10 items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-medium transition-colors ${
              selected
                ? "border-slate-950 bg-slate-950 text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
            }`}
          >
            {opt.icon && <opt.icon className="h-3.5 w-3.5 shrink-0" />}
            {opt.emoji && <span className="shrink-0">{opt.emoji}</span>}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
