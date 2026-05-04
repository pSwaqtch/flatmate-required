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
            className={`h-9 px-4 rounded-full text-sm font-medium border transition-all ${
              selected
                ? "border-primary bg-primary text-white shadow-sm"
                : "border-border bg-muted/40 text-muted-foreground hover:border-muted-foreground/40 hover:text-foreground"
            }`}
          >
            {opt.icon && <opt.icon className="mr-1.5 h-3.5 w-3.5" />}
            {opt.emoji && <span className="mr-1.5">{opt.emoji}</span>}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
