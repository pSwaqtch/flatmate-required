import { AlertCircle } from "lucide-react";

type FloatingErrorBannerProps = {
  message: string;
};

export function FloatingErrorBanner({ message }: FloatingErrorBannerProps) {
  return (
    <div
      role="alert"
      aria-live="polite"
      className="fixed left-1/2 top-20 z-40 w-[min(92vw,42rem)] -translate-x-1/2 rounded-2xl border border-red-200 bg-white px-4 py-3 shadow-[0_16px_40px_rgba(15,23,42,0.12)]"
    >
      <div className="flex items-start gap-3 text-sm font-medium text-red-700">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertCircle className="h-4 w-4" />
        </div>
        <p className="leading-6">{message}</p>
      </div>
    </div>
  );
}
