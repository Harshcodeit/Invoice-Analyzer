export const SCENARIO_BRIEFINGS = {
  "happy-path": {
    badge: "AUTO-APPROVE",
    badgeClass: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30",
    category: "Baseline • Native PDF",
    trapSummary:
      "Clean machine-readable invoice matching an open Purchase Order with zero line-item or tax discrepancy.",
    erpContext: "PO-8810 ($4,200.00 open) • Approved Vendor VND-101",
    caughtAt: "Passes all 4 stages → Straight-through ERP posting",
  },
  "partial-po-split": {
    badge: "HOLD FOR REVIEW",
    badgeClass: "bg-amber-500/15 text-amber-800 border-amber-500/30",
    category: "Edge Case 01 • Stateful Drawdown",
    trapSummary:
      "Vendor bills the 2nd tranche (40 units = $4,000) of a $10,000 PO where $6,000 was already paid, while sneaking in an uncontracted $500 liftgate freight charge.",
    erpContext:
      "PO-4092 ($10,000 total − $6,000 prior invoice = $4,000 remaining)",
    caughtAt:
      "Stage 3 (SQLAlchemy) flags $500 over-drawdown + uncontracted line",
  },
  "silent-duplicate": {
    badge: "REJECT",
    badgeClass: "bg-rose-500/15 text-rose-800 border-rose-500/30",
    category: "Edge Case 02 • Fuzzy Fraud / Dupe",
    trapSummary:
      "Vendor re-submits an already-paid invoice 19 days later with an altered suffix (INV-8821-R) and new date to bypass naive string matching.",
    erpContext: "INV-8821 ($3,420.00) already approved on 2026-11-05",
    caughtAt:
      "Stage 3 (SQLAlchemy) catches identical SHA-256 line fingerprint within 30d",
  },
  "implicit-po-embedded-tax": {
    badge: "HOLD FOR REVIEW",
    badgeClass: "bg-amber-500/15 text-amber-800 border-amber-500/30",
    category: "Edge Case 03 • Multimodal & Heuristic",
    trapSummary:
      "Skewed scan omits the PO number entirely and bundles 18% GST inside a single $11,800 line item. Requires tax back-calculation and fuzzy PO linking.",
    erpContext: "Open Blanket Retainer PO-5501 ($10,000 base) for VND-104",
    caughtAt:
      "Stage 1 separates $10k + $1.8k tax; Stage 3 flags heuristic PO match",
  },
  "uom-mismatch-trap": {
    badge: "HOLD FOR REVIEW",
    badgeClass: "bg-amber-500/15 text-amber-800 border-amber-500/30",
    category: "Edge Case 04 • Semantic Trap",
    trapSummary:
      "Math matches to the cent (500 × $10 = $5,000), fooling total-amount checks—but the invoice bills 500 single UNITs instead of 500 BOXes (a 50× quantity short-ship).",
    erpContext: "PO-6190 specifies 500 BOX @ $10.00/BOX",
    caughtAt: "Stage 3 (SQLAlchemy) catches UNIT vs BOX semantic conflict",
  },
};
