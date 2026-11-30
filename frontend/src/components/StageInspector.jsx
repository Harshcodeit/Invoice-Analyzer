import { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Code2,
  Eye,
  Mail,
} from "lucide-react";

export default function StageInspector({
  data,
  activeStage,
  hoveredField,
  setHoveredField,
}) {
  const [viewMode, setViewMode] = useState("visual"); // 'visual' | 'json'

  const stagePayloads = {
    1: data.stage_1_extraction,
    2: data.stage_2_validation,
    3: data.stage_3_po_matching,
    4: data.stage_4_decision,
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
      {/* Inspector Header */}
      <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
          Stage {activeStage} X-Ray Inspector
        </span>
        <div className="flex bg-slate-200/80 p-0.5 rounded-lg text-xs">
          <button
            onClick={() => setViewMode("visual")}
            className={`px-2.5 py-1 rounded-md flex items-center gap-1 font-medium cursor-pointer ${
              viewMode === "visual"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600"
            }`}
          >
            <Eye className="w-3.5 h-3.5" /> Visual Trace
          </button>
          <button
            onClick={() => setViewMode("json")}
            className={`px-2.5 py-1 rounded-md flex items-center gap-1 font-medium cursor-pointer ${
              viewMode === "json"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600"
            }`}
          >
            <Code2 className="w-3.5 h-3.5" /> Raw JSON
          </button>
        </div>
      </div>

      <div className="p-5 overflow-y-auto max-h-[580px]">
        {viewMode === "json" ? (
          <pre className="bg-slate-950 text-emerald-400 p-4 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed">
            {JSON.stringify(stagePayloads[activeStage], null, 2)}
          </pre>
        ) : (
          <>
            {activeStage === 1 && (
              <Stage1View
                s1={data.stage_1_extraction}
                hoveredField={hoveredField}
                setHoveredField={setHoveredField}
              />
            )}
            {activeStage === 2 && <Stage2View s2={data.stage_2_validation} />}
            {activeStage === 3 && <Stage3View s3={data.stage_3_po_matching} />}
            {activeStage === 4 && <Stage4View s4={data.stage_4_decision} />}
          </>
        )}
      </div>
    </div>
  );
}

// function Stage1View({ s1 }) {
//   const fields = [
//     ["Vendor Name", s1.vendor_name],
//     ["Invoice Number", s1.invoice_number],
//     ["Invoice Date", s1.invoice_date],
//     ["PO Reference", s1.po_number],
//     ["Currency", s1.currency],
//     ["Subtotal", s1.subtotal],
//     ["Tax Amount", s1.tax_amount],
//     ["Grand Total", s1.grand_total],
//   ];

//   return (
//     <div className="space-y-4">
//       <div className="flex flex-wrap gap-2 text-xs">
//         <span className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 font-semibold">
//           Pipeline: {s1.source_type}
//         </span>
//         {s1.tax_embedded && (
//           <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 font-semibold">
//             Embedded Tax Back-Calculated
//           </span>
//         )}
//       </div>

//       <div className="grid grid-cols-2 gap-2.5">
//         {fields.map(([label, field]) => (
//           <div
//             key={label}
//             className="p-3 rounded-lg border border-slate-200 bg-slate-50/50"
//           >
//             <div className="flex justify-between text-[11px] text-slate-500">
//               <span>{label}</span>
//               <span className="font-mono text-emerald-700">
//                 {Math.round((field?.confidence || 0) * 100)}% conf
//               </span>
//             </div>
//             <div className="font-semibold text-sm text-slate-900 mt-1 truncate">
//               {field?.value !== null && field?.value !== undefined ? (
//                 String(field.value)
//               ) : (
//                 <span className="text-amber-600 italic">null</span>
//               )}
//             </div>
//           </div>
//         ))}
//       </div>
//     </div>
//   );
// }

function Stage1View({ s1, hoveredField, setHoveredField }) {
  const fields = [
    ["vendor_name", "Vendor Name", s1.vendor_name],
    ["invoice_number", "Invoice Number", s1.invoice_number],
    ["invoice_date", "Invoice Date", s1.invoice_date],
    ["po_number", "PO Reference", s1.po_number],
    ["currency", "Currency", s1.currency],
    ["subtotal", "Subtotal", s1.subtotal],
    ["tax_amount", "Tax Amount", s1.tax_amount],
    ["grand_total", "Grand Total", s1.grand_total],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap gap-2">
          <span className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 font-semibold">
            Pipeline: {s1.source_type}
          </span>
          {s1.tax_embedded && (
            <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 font-semibold">
              Embedded Tax Back-Calculated
            </span>
          )}
        </div>
        <span className="text-[11px] text-slate-400">
          Hover any card to locate on document
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {fields.map(([key, label, field]) => {
          const isHovered = hoveredField === key;
          return (
            <div
              key={key}
              onMouseEnter={() => setHoveredField?.(key)}
              onMouseLeave={() => setHoveredField?.(null)}
              className={`p-3 rounded-xl border transition cursor-default ${
                isHovered
                  ? "border-amber-400 bg-amber-50/70 shadow-2xs"
                  : "border-slate-200 bg-slate-50/50 hover:border-indigo-300"
              }`}
            >
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>{label}</span>
                <span className="font-mono text-emerald-700">
                  {Math.round((field?.confidence || 0) * 100)}%
                </span>
              </div>
              <div className="font-semibold text-sm text-slate-900 mt-1 truncate">
                {field?.value !== null && field?.value !== undefined ? (
                  String(field.value)
                ) : (
                  <span className="text-amber-600 italic">null</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Stage2View({ s2 }) {
  return (
    <div className="space-y-3">
      <div className="text-xs text-slate-500 mb-2">
        Deterministic <strong>Pydantic v2</strong> schema and arithmetic
        verification before touching the ERP database:
      </div>
      {s2.checks.map((chk, idx) => (
        <div
          key={idx}
          className={`p-3.5 rounded-xl border flex items-start gap-3 ${
            chk.passed
              ? "bg-emerald-50/50 border-emerald-200"
              : "bg-rose-50 border-rose-200"
          }`}
        >
          {chk.passed ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="font-semibold text-sm text-slate-900">
              {chk.label}
            </div>
            <div className="text-xs text-slate-600 mt-0.5">{chk.detail}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Stage3View({ s3 }) {
  return (
    <div className="space-y-4">
      {/* Drawdown Summary Cards */}
      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-[11px] text-slate-500">PO Total</div>
          <div className="font-bold text-sm text-slate-900 mt-0.5">
            {s3.po_total_amount != null
              ? `$${s3.po_total_amount.toLocaleString()}`
              : "—"}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-[11px] text-slate-500">Prior Billed</div>
          <div className="font-bold text-sm text-slate-900 mt-0.5">
            ${s3.prior_billed_amount.toLocaleString()}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-[11px] text-slate-500">Open Balance</div>
          <div className="font-bold text-sm text-indigo-700 mt-0.5">
            {s3.remaining_po_balance != null
              ? `$${s3.remaining_po_balance.toLocaleString()}`
              : "—"}
          </div>
        </div>
      </div>

      {/* Flags / Policy Exceptions */}
      {s3.flags.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-amber-800 uppercase tracking-wider">
            SQLAlchemy Engine Flags
          </div>
          {s3.flags.map((flag, i) => (
            <div
              key={i}
              className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{flag}</span>
            </div>
          ))}
        </div>
      )}

      {/* Line-Item Comparison Table */}
      {s3.line_comparisons.length > 0 && (
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-600 font-semibold">
              <tr>
                <th className="p-2.5">Invoice Line</th>
                <th className="p-2.5">Inv vs PO</th>
                <th className="p-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {s3.line_comparisons.map((lc, idx) => (
                <tr key={idx}>
                  <td className="p-2.5 font-medium text-slate-800">
                    {lc.invoice_desc}
                  </td>
                  <td className="p-2.5 font-mono text-[11px] text-slate-600">
                    {lc.inv_qty} {lc.inv_uom} @ ${lc.inv_unit_price}
                    {lc.po_uom && (
                      <div className="text-slate-400">
                        PO: {lc.po_qty} {lc.po_uom} @ ${lc.po_unit_price}
                      </div>
                    )}
                  </td>
                  <td className="p-2.5">
                    <span
                      className={`px-2 py-0.5 rounded font-semibold text-[10px] ${
                        lc.status === "MATCH"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {lc.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stage4View({ s4 }) {
  const styles = {
    AUTO_APPROVE: "bg-emerald-50 border-emerald-300 text-emerald-950",
    HOLD_FOR_REVIEW: "bg-amber-50 border-amber-300 text-amber-950",
    REJECT: "bg-rose-50 border-rose-300 text-rose-950",
  };

  return (
    <div className="space-y-4">
      <div
        className={`p-4 rounded-xl border ${styles[s4.decision] || styles.HOLD_FOR_REVIEW}`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider">
            {s4.decision.replaceAll("_", " ")}
          </span>
          <span className="text-xs font-mono">
            Confidence: {Math.round(s4.confidence * 100)}%
          </span>
        </div>
        <h3 className="font-bold text-base mt-1">{s4.summary_headline}</h3>
        <p className="text-xs mt-1 opacity-85">
          Next Action: {s4.recommended_action}
        </p>
      </div>

      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
          Audit Reasoning Trace
        </div>
        <ol className="space-y-2 list-decimal list-inside text-xs text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          {s4.reasoning_steps.map((step, i) => (
            <li key={i} className="leading-relaxed">
              {step}
            </li>
          ))}
        </ol>
      </div>

      {s4.draft_communication && (
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5" /> Generated Vendor Communication
            Draft
          </div>
          <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs whitespace-pre-wrap leading-relaxed">
            {s4.draft_communication}
          </div>
        </div>
      )}
    </div>
  );
}
