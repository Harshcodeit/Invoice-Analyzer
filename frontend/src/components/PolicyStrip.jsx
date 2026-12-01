import { useState } from "react";
import { ShieldCheck, Info } from "lucide-react";

export default function PolicyStrip({ walkthrough }) {
  const [hoveredRule, setHoveredRule] = useState(null);

  const s2 = walkthrough?.stage_2_validation;
  const s3 = walkthrough?.stage_3_po_matching;

  // Detect whether each policy rule was triggered on the active invoice
  const toleranceTriggered = s3 && s3.matched_po_number && !s3.within_tolerance;
  const dupeTriggered = s3?.duplicate_detected;
  const ocrTriggered = s2?.checks?.some(
    (c) => c.rule_id?.startsWith("CONF_") && !c.passed,
  );

  const policies = [
    {
      id: "tolerance",
      label: "Tolerance",
      value: "±2% / $50",
      triggered: toleranceTriggered,
      stage: "Stage 3 • SQLAlchemy Matcher",
      title: "Cumulative PO Variance Threshold",
      formula: "allowed_overage = min(remaining_po_balance × 2%, $50.00)",
      explanation:
        "Compares invoice subtotal against the PO’s remaining open balance (Total PO minus prior approved invoices), preventing sneaky over-billing across split shipments.",
    },
    {
      id: "dupe",
      label: "Dupe Window",
      value: "30d",
      triggered: dupeTriggered,
      stage: "Stage 3 • SQLAlchemy Matcher",
      title: "Exact + SHA-256 Fuzzy Deduplication",
      formula:
        "SHA256(sorted(desc + qty + unit_price)) + vendor_id + total within 30 days",
      explanation:
        "Blocks both exact invoice number repeats and re-issued invoices where a vendor alters the invoice suffix (e.g., -R) or date within a 30-day lookback window.",
    },
    {
      id: "ocr",
      label: "Min OCR",
      value: "80%",
      triggered: ocrTriggered,
      stage: "Stage 2 • Pydantic Guardrails",
      title: "Extraction Confidence Floor",
      formula:
        "field.confidence >= 0.80 for Vendor, Invoice #, Date & Grand Total",
      explanation:
        "Flags blurry, skewed, or low-confidence Vision OCR fields for human verification before allowing automated ERP posting.",
    },
  ];

  return (
    <div className="hidden lg:flex items-center gap-2 bg-slate-50 border border-slate-200/90 px-3 py-1.5 rounded-xl text-[11px] text-slate-600 relative">
      <span className="font-semibold text-slate-800 flex items-center gap-1 mr-1">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
        Policy:
      </span>

      {policies.map((pol, idx) => (
        <div key={pol.id} className="flex items-center">
          {idx > 0 && <span className="text-slate-300 mx-1.5">|</span>}
          <div
            onMouseEnter={() => setHoveredRule(pol.id)}
            onMouseLeave={() => setHoveredRule(null)}
            className="relative"
          >
            <button
              type="button"
              className={`px-2 py-0.5 rounded-md transition flex items-center gap-1 cursor-help ${
                pol.triggered
                  ? "bg-amber-100 text-amber-900 font-semibold ring-1 ring-amber-400/60"
                  : "hover:bg-white hover:shadow-2xs text-slate-600"
              }`}
            >
              <span>{pol.label}</span>
              <strong className="font-mono text-slate-900">{pol.value}</strong>
              <Info className="w-3 h-3 text-slate-400" />
            </button>

            {/* Hover Popover Card */}
            {hoveredRule === pol.id && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2.5 w-80 bg-slate-900 text-white rounded-xl shadow-2xl border border-slate-700 p-3.5 z-50 pointer-events-none text-left">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                    {pol.stage}
                  </span>
                  {pol.triggered ? (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                      Triggered on Current Invoice
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      Passed
                    </span>
                  )}
                </div>

                <div className="font-bold text-xs text-white">{pol.title}</div>
                <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
                  {pol.explanation}
                </p>

                <div className="mt-2.5 p-2 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[10px] text-emerald-400 break-words">
                  {pol.formula}
                </div>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
