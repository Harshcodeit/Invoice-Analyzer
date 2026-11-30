import {
  ScanSearch,
  ShieldAlert,
  GitCompare,
  Gavel,
  ChevronRight,
} from "lucide-react";

export default function PipelineStepper({ data, activeStage, setActiveStage }) {
  const stages = [
    {
      id: 1,
      title: "1. Extraction",
      subtitle: data.stage_1_extraction.source_type,
      ms: data.stage_1_extraction.extraction_ms,
      icon: ScanSearch,
      ok: true,
    },
    {
      id: 2,
      title: "2. Pydantic Guardrails",
      subtitle: data.stage_2_validation.is_valid
        ? "Schema & Math Valid"
        : "Validation Failed",
      ms: data.stage_2_validation.duration_ms,
      icon: ShieldAlert,
      ok: data.stage_2_validation.is_valid,
    },
    {
      id: 3,
      title: "3. SQLAlchemy PO Match",
      subtitle:
        data.stage_3_po_matching.matched_po_number ||
        data.stage_3_po_matching.match_method,
      ms: data.stage_3_po_matching.duration_ms,
      icon: GitCompare,
      ok:
        data.stage_3_po_matching.flags.length === 0 &&
        !data.stage_3_po_matching.duplicate_detected,
    },
    {
      id: 4,
      title: "4. Reasoned Decision",
      subtitle: data.stage_4_decision.decision.replaceAll("_", " "),
      ms: data.stage_4_decision.duration_ms,
      icon: Gavel,
      decision: data.stage_4_decision.decision,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
      {stages.map((st, idx) => {
        const Icon = st.icon;
        const isActive = activeStage === st.id;

        let badgeColor = st.ok
          ? "bg-emerald-100 text-emerald-800"
          : "bg-amber-100 text-amber-800";
        if (st.decision === "AUTO_APPROVE")
          badgeColor = "bg-emerald-100 text-emerald-800";
        if (st.decision === "HOLD_FOR_REVIEW")
          badgeColor = "bg-amber-100 text-amber-800";
        if (st.decision === "REJECT") badgeColor = "bg-rose-100 text-rose-800";

        return (
          <button
            key={st.id}
            onClick={() => setActiveStage(st.id)}
            className={`relative text-left p-3.5 rounded-xl border transition cursor-pointer ${
              isActive
                ? "bg-white border-indigo-600 ring-2 ring-indigo-600/15 shadow-xs"
                : "bg-white border-slate-200 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div
                className={`p-1.5 rounded-lg ${isActive ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"}`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                {st.ms}ms
              </span>
            </div>
            <div className="font-semibold text-sm text-slate-900 flex items-center justify-between">
              {st.title}
              {idx < 3 && (
                <ChevronRight className="w-4 h-4 text-slate-300 hidden xl:block" />
              )}
            </div>
            <div className="mt-1.5">
              <span
                className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md ${badgeColor}`}
              >
                {st.subtitle}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
