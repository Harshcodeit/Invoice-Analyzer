import { PlayCircle, Sparkles, ShieldCheck } from "lucide-react";

export default function ScenarioSidebar({ scenarios, selectedId, onSelect }) {
  return (
    <aside className="w-full lg:w-72 bg-white border-r border-slate-200 p-4 flex flex-col justify-between shrink-0">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          Curated Case Studies
        </div>
        <div className="space-y-2">
          {scenarios.map((sc) => {
            const isSelected = sc.id === selectedId;
            return (
              <button
                key={sc.id}
                onClick={() => onSelect(sc.id)}
                className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                  isSelected
                    ? "bg-indigo-50/80 border-indigo-500 shadow-xs"
                    : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`text-sm font-semibold ${isSelected ? "text-indigo-950" : "text-slate-800"}`}
                  >
                    {sc.title}
                  </span>
                  <PlayCircle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected ? "text-indigo-600" : "text-slate-400"}`}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {sc.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Policy Box */}
      <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 space-y-1.5">
        <div className="font-semibold text-slate-800 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          Active AP Guardrails
        </div>
        <div className="flex justify-between">
          <span>Amount Tolerance:</span>
          <span className="font-mono font-medium">±2.0% / $50</span>
        </div>
        <div className="flex justify-between">
          <span>Duplicate Lookback:</span>
          <span className="font-mono font-medium">30 Days</span>
        </div>
        <div className="flex justify-between">
          <span>Min OCR Confidence:</span>
          <span className="font-mono font-medium">80%</span>
        </div>
      </div>
    </aside>
  );
}
