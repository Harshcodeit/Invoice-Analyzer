import { useEffect, useState } from "react";
import { fetchPastRuns } from "../api/invoiceApi";
import {
  History,
  RefreshCw,
  ArrowUpRight,
  FileUp,
  Sparkles,
} from "lucide-react";

export default function PastRunsDashboard({ onInspectRun }) {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("ALL"); // 'ALL' | 'LIVE_UPLOAD' | 'WALKTHROUGH'
  const [loading, setLoading] = useState(true);

  const loadRuns = async () => {
    setLoading(true);
    try {
      const res = await fetchPastRuns();
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRuns();
  }, []);

  if (loading || !data) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        Loading execution history...
      </div>
    );
  }

  const { metrics, runs } = data;
  const filteredRuns = runs.filter((r) =>
    filter === "ALL" ? true : r.run_source === filter,
  );

  const decisionBadge = (decision) => {
    if (decision === "AUTO_APPROVE")
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    if (decision === "HOLD_FOR_REVIEW")
      return "bg-amber-100 text-amber-800 border-amber-200";
    return "bg-rose-100 text-rose-800 border-rose-200";
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-600" />
            Dashboard of Past Pipeline Runs
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Every PDF upload and walkthrough execution is logged with its full
            4-stage audit trace.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-white border border-slate-200 p-1 rounded-xl text-xs">
            {[
              ["ALL", "All Runs"],
              ["LIVE_UPLOAD", "Live PDFs"],
              ["WALKTHROUGH", "Case Studies"],
            ].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setFilter(val)}
                className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                  filter === val
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            onClick={loadRuns}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-xl hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Total Runs</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {metrics.total_runs}
          </div>
        </div>
        <div className="bg-white border border-emerald-200 rounded-2xl p-4">
          <div className="text-xs text-emerald-700 font-medium">
            Auto-Approved
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {metrics.auto_approved}
          </div>
        </div>
        <div className="bg-white border border-amber-200 rounded-2xl p-4">
          <div className="text-xs text-amber-700 font-medium">
            Held for Review
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-1">
            {metrics.held_for_review}
          </div>
        </div>
        <div className="bg-white border border-rose-200 rounded-2xl p-4">
          <div className="text-xs text-rose-700 font-medium">Rejected</div>
          <div className="text-2xl font-bold text-rose-700 mt-1">
            {metrics.rejected}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 col-span-2 sm:col-span-1">
          <div className="text-xs text-slate-500">Avg Pipeline Time</div>
          <div className="text-2xl font-bold text-indigo-600 mt-1 font-mono">
            {metrics.avg_latency_ms}ms
          </div>
        </div>
      </div>

      {/* Runs Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="p-3.5">Run #</th>
                <th className="p-3.5">Source / Input</th>
                <th className="p-3.5">Vendor</th>
                <th className="p-3.5">Invoice / PO</th>
                <th className="p-3.5 text-right">Grand Total</th>
                <th className="p-3.5">Decision & Reason</th>
                <th className="p-3.5 text-right">Latency</th>
                <th className="p-3.5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRuns.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    No runs recorded for this filter yet. Upload a PDF or run a
                    scenario to populate history.
                  </td>
                </tr>
              ) : (
                filteredRuns.map((run) => (
                  <tr key={run.id} className="hover:bg-slate-50/80 transition">
                    <td className="p-3.5 font-mono text-slate-500">
                      #{run.id}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                        {run.run_source === "LIVE_UPLOAD" ? (
                          <FileUp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        )}
                        <span className="truncate max-w-[200px]">
                          {run.file_or_scenario}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {new Date(run.created_at).toLocaleString()}
                      </div>
                    </td>
                    <td className="p-3.5 font-medium text-slate-800">
                      {run.vendor_name}
                    </td>
                    <td className="p-3.5 font-mono text-[11px]">
                      <div>{run.invoice_number}</div>
                      <div className="text-indigo-600">
                        {run.po_number || "No PO"}
                      </div>
                    </td>
                    <td className="p-3.5 text-right font-mono font-semibold text-slate-900">
                      $
                      {run.grand_total.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      {run.currency}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border ${decisionBadge(
                          run.decision,
                        )}`}
                      >
                        {run.decision.replaceAll("_", " ")}
                      </span>
                      <div className="text-[11px] text-slate-500 mt-1 max-w-xs truncate">
                        {run.summary_headline}
                      </div>
                    </td>
                    <td className="p-3.5 text-right font-mono text-slate-500">
                      {run.total_duration_ms}ms
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => onInspectRun(run.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold transition cursor-pointer"
                      >
                        Open Trace <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
