import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Sparkles,
  ShieldAlert,
  Database,
  CheckCircle2,
} from "lucide-react";
import { SCENARIO_BRIEFINGS } from "../data/scenarioMeta";

export default function ScenarioDropdown({
  scenarios,
  selectedId,
  onSelect,
  activeTitle,
}) {
  const [open, setOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState(selectedId || "happy-path");
  const containerRef = useRef(null);

  useEffect(() => {
    if (selectedId) setHoveredId(selectedId);
  }, [selectedId]);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const previewMeta =
    SCENARIO_BRIEFINGS[hoveredId] || SCENARIO_BRIEFINGS["happy-path"];
  const hoveredScenario =
    scenarios.find((s) => s.id === hoveredId) || scenarios[0];

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2.5 bg-slate-800 hover:bg-slate-700/90 border border-slate-700 text-white px-3.5 py-2 rounded-xl text-xs font-medium transition cursor-pointer"
      >
        <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
        <span className="text-slate-400 hidden sm:inline">Case Study:</span>
        <span className="font-semibold max-w-[210px] truncate">
          {activeTitle || "Select Scenario"}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 mt-2.5 w-[92vw] max-w-3xl bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 grid grid-cols-1 md:grid-cols-12">
          {/* Left Column: Scenario List */}
          <div className="md:col-span-6 bg-slate-50/80 border-b md:border-b-0 md:border-r border-slate-200 p-3 space-y-1.5">
            <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Hover to Inspect • Click to Run
            </div>
            {scenarios.map((sc) => {
              const meta = SCENARIO_BRIEFINGS[sc.id];
              const isSelected = sc.id === selectedId;
              const isHovered = sc.id === hoveredId;

              return (
                <button
                  key={sc.id}
                  onMouseEnter={() => setHoveredId(sc.id)}
                  onFocus={() => setHoveredId(sc.id)}
                  onClick={() => {
                    onSelect(sc.id);
                    setOpen(false);
                  }}
                  className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer flex items-start justify-between gap-2 ${
                    isHovered
                      ? "bg-white border-indigo-500 shadow-xs"
                      : isSelected
                        ? "bg-indigo-50/60 border-indigo-200"
                        : "bg-transparent border-transparent hover:bg-white"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {sc.title}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {meta?.category}
                    </div>
                  </div>
                  {meta && (
                    <span
                      className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-md border ${meta.badgeClass}`}
                    >
                      {meta.badge.split(" ")[0]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Column: Dynamic Hover Briefing Card */}
          <div className="md:col-span-6 p-5 flex flex-col justify-between bg-white">
            {hoveredScenario && previewMeta && (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                      {previewMeta.category}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${previewMeta.badgeClass}`}
                    >
                      {previewMeta.badge}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-1.5">
                    {hoveredScenario.title}
                  </h3>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                    The Scenario & Edge Case Trap
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {previewMeta.trapSummary}
                  </p>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2">
                    <Database className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-700">
                        ERP State:{" "}
                      </span>
                      <span className="text-slate-600 font-mono text-[11px]">
                        {previewMeta.erpContext}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-700">
                        Pipeline Behavior:{" "}
                      </span>
                      <span className="text-slate-600">
                        {previewMeta.caughtAt}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={() => {
                onSelect(hoveredId);
                setOpen(false);
              }}
              className="mt-5 w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-2.5 rounded-xl transition cursor-pointer"
            >
              Load This Case Study →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
