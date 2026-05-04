import { ShieldCheck, GraduationCap, MapPinned } from "lucide-react";

const TRUST_ITEMS = [
  { icon: GraduationCap, title: "Nirma only", text: "Built for students on campus and nearby" },
  { icon: ShieldCheck, title: "Verified access", text: "Google login and phone verification" },
  { icon: MapPinned, title: "Location first", text: "Search by area, landmark, and commute" },
];

export function HomeTrustStrip() {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {TRUST_ITEMS.map(({ icon: Icon, title, text }) => (
        <div key={title} className="rounded-[1.5rem] border border-slate-200 bg-white px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-950">
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-950">{title}</p>
              <p className="text-xs leading-relaxed text-slate-500">{text}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
