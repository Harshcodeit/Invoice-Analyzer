import hashlib
import time
from datetime import timedelta
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.models import InvoiceRecord, PurchaseOrder, Vendor
from app.schema import LineComparison, POMatchStageResult, ValidatedInvoice


def compute_line_fingerprint(inv: ValidatedInvoice) -> str:
    """Creates a normalized hash of line items to catch re-issued duplicate invoices."""
    canonical = sorted(
        f"{item.description.strip().lower()}:{round(item.quantity, 2)}:{round(item.unit_price, 2)}"
        for item in inv.line_items
    )
    raw = "|".join(canonical).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()[:16]


def run_po_matching_engine(db: Session, inv: ValidatedInvoice) -> POMatchStageResult:
    start = time.perf_counter()
    flags: list[str] = []

    # 1. Vendor Master Lookup (case-insensitive)
    vendor = db.scalar(
        select(Vendor).where(func.lower(Vendor.name) == inv.vendor_name.strip().lower())
    )
    if not vendor:
        return POMatchStageResult(
            duration_ms=max(1, int((time.perf_counter() - start) * 1000)),
            vendor_id=None,
            vendor_approved=False,
            duplicate_detected=False,
            match_method="UNMATCHED",
            invoice_subtotal=inv.subtotal,
            within_tolerance=False,
            currency_match=False,
            uom_match=False,
            line_comparisons=[],
            flags=[f"Unrecognized vendor '{inv.vendor_name}' not found in Approved Vendor Master."],
        )

    if not vendor.is_approved:
        flags.append(f"Vendor {vendor.id} ({vendor.name}) is currently SUSPENDED / UNAPPROVED.")

    # 2. Duplicate Detection (Exact Invoice # OR Fuzzy Fingerprint within 30 days)
    fingerprint = compute_line_fingerprint(inv)
    window_start = inv.invoice_date - timedelta(days=settings.DUPLICATE_WINDOW_DAYS)

    exact_dupe = db.scalar(
        select(InvoiceRecord).where(
            InvoiceRecord.vendor_id == vendor.id,
            func.lower(InvoiceRecord.invoice_number) == inv.invoice_number.strip().lower(),
            InvoiceRecord.decision != "REJECTED",
        )
    )
    fuzzy_dupe = db.scalar(
        select(InvoiceRecord).where(
            InvoiceRecord.vendor_id == vendor.id,
            InvoiceRecord.line_fingerprint == fingerprint,
            InvoiceRecord.grand_total == inv.grand_total,
            InvoiceRecord.invoice_date >= window_start,
            InvoiceRecord.decision != "REJECTED",
        )
    )

    dupe_record = exact_dupe or fuzzy_dupe
    if dupe_record:
        reason = (
            f"Exact duplicate of {dupe_record.invoice_number}"
            if exact_dupe
            else f"Fuzzy duplicate of {dupe_record.invoice_number} (identical line items & ${dupe_record.grand_total:,.2f} billed on {dupe_record.invoice_date})"
        )
        flags.append(reason)
        return POMatchStageResult(
            duration_ms=max(1, int((time.perf_counter() - start) * 1000)),
            vendor_id=vendor.id,
            vendor_approved=vendor.is_approved,
            duplicate_detected=True,
            duplicate_invoice_ref=dupe_record.invoice_number,
            match_method="EXACT_PO" if inv.po_number else "UNMATCHED",
            matched_po_number=inv.po_number,
            invoice_subtotal=inv.subtotal,
            within_tolerance=False,
            currency_match=True,
            uom_match=True,
            line_comparisons=[],
            flags=flags,
        )

    # 3. Purchase Order Lookup (Explicit first, then Heuristic fallback)
    po: PurchaseOrder | None = None
    match_method = "UNMATCHED"

    if inv.po_number:
        po = db.scalar(
            select(PurchaseOrder).where(
                func.lower(PurchaseOrder.po_number) == inv.po_number.strip().lower(),
                PurchaseOrder.vendor_id == vendor.id,
            )
        )
        if po:
            match_method = "EXACT_PO"
        else:
            flags.append(f"Referenced PO '{inv.po_number}' does not exist for vendor {vendor.name}.")
    else:
        # Heuristic lookup: Open PO for same vendor within date window & close in amount
        po_window = inv.invoice_date - timedelta(days=settings.IMPLICIT_PO_WINDOW_DAYS)
        candidate_pos = db.scalars(
            select(PurchaseOrder).where(
                PurchaseOrder.vendor_id == vendor.id,
                PurchaseOrder.status.in_(["OPEN", "PARTIAL"]),
                PurchaseOrder.issued_date >= po_window,
            )
        ).all()

        for cand in candidate_pos:
            if abs(cand.total_amount - inv.subtotal) <= max(cand.total_amount * 0.05, 100.0):
                po = cand
                match_method = "HEURISTIC_PO"
                flags.append(
                    f"No explicit PO on invoice; heuristically linked to {po.po_number} based on vendor, date, and amount proximity."
                )
                break

    if not po:
        flags.append("No matching open Purchase Order found.")
        return POMatchStageResult(
            duration_ms=max(1, int((time.perf_counter() - start) * 1000)),
            vendor_id=vendor.id,
            vendor_approved=vendor.is_approved,
            duplicate_detected=False,
            match_method="UNMATCHED",
            invoice_subtotal=inv.subtotal,
            within_tolerance=False,
            currency_match=False,
            uom_match=False,
            line_comparisons=[],
            flags=flags,
        )

    # 4. Currency Check
    currency_match = inv.currency.upper() == po.currency.upper()
    if not currency_match:
        flags.append(f"Currency mismatch: Invoice billed in {inv.currency}, but {po.po_number} is in {po.currency}.")

    # 5. Cumulative PO Drawdown Calculation
    prior_billed = db.scalar(
        select(func.coalesce(func.sum(InvoiceRecord.subtotal), 0.0)).where(
            InvoiceRecord.po_number == po.po_number,
            InvoiceRecord.decision == "APPROVED",
        )
    ) or 0.0

    remaining_balance = round(po.total_amount - prior_billed, 2)
    variance_amount = round(inv.subtotal - remaining_balance, 2)
    variance_pct = round((variance_amount / remaining_balance), 4) if remaining_balance > 0 else 1.0

    max_allowed_overage = min(
        remaining_balance * settings.AMOUNT_TOLERANCE_PCT,
        settings.AMOUNT_TOLERANCE_ABS,
    )
    within_tolerance = variance_amount <= max_allowed_overage and remaining_balance > 0

    if variance_amount > max_allowed_overage:
        flags.append(
            f"Invoice subtotal (${inv.subtotal:,.2f}) exceeds remaining PO balance (${remaining_balance:,.2f}) by ${variance_amount:,.2f} (max tolerance: ${max_allowed_overage:,.2f})."
        )

    # 6. Line-by-Line Comparison (UoM, Unit Price, Uncontracted Lines)
    line_comparisons: list[LineComparison] = []
    uom_match = True
    po_lines = list(po.lines)

    for inv_line in inv.line_items:
        # Match line item by substring or token overlap
        matched_po_line = next(
            (
                pl for pl in po_lines
                if pl.description.lower() in inv_line.description.lower()
                or inv_line.description.lower() in pl.description.lower()
            ),
            po_lines[0] if len(po_lines) == 1 and len(inv.line_items) == 1 else None,
        )

        if not matched_po_line:
            flags.append(f"Uncontracted line item on invoice: '{inv_line.description}' (${inv_line.line_total:,.2f}).")
            line_comparisons.append(
                LineComparison(
                    invoice_desc=inv_line.description,
                    po_desc=None,
                    inv_qty=inv_line.quantity,
                    po_qty=None,
                    inv_uom=inv_line.uom,
                    po_uom=None,
                    inv_unit_price=inv_line.unit_price,
                    po_unit_price=None,
                    inv_total=inv_line.line_total,
                    status="UNCONTRACTED_LINE",
                    note="Line item does not appear on Purchase Order.",
                )
            )
            continue

        if inv_line.uom.upper() != matched_po_line.uom.upper():
            uom_match = False
            flags.append(
                f"Unit-of-Measure mismatch on '{inv_line.description}': Invoice specifies {inv_line.uom}, PO specifies {matched_po_line.uom}."
            )
            status = "UOM_MISMATCH"
            note = f"UoM conflict ({inv_line.uom} vs {matched_po_line.uom})"
        elif abs(inv_line.unit_price - matched_po_line.unit_price) > 0.01:
            status = "PRICE_VARIANCE"
            note = f"Unit price ${inv_line.unit_price} vs PO ${matched_po_line.unit_price}"
            flags.append(note)
        else:
            status = "MATCH"
            note = "Exact rate & UoM match"

        line_comparisons.append(
            LineComparison(
                invoice_desc=inv_line.description,
                po_desc=matched_po_line.description,
                inv_qty=inv_line.quantity,
                po_qty=matched_po_line.quantity,
                inv_uom=inv_line.uom,
                po_uom=matched_po_line.uom,
                inv_unit_price=inv_line.unit_price,
                po_unit_price=matched_po_line.unit_price,
                inv_total=inv_line.line_total,
                status=status,
                note=note,
            )
        )

    duration_ms = max(1, int((time.perf_counter() - start) * 1000))

    return POMatchStageResult(
        duration_ms=duration_ms,
        vendor_id=vendor.id,
        vendor_approved=vendor.is_approved,
        duplicate_detected=False,
        match_method=match_method,
        matched_po_number=po.po_number,
        po_total_amount=po.total_amount,
        prior_billed_amount=prior_billed,
        remaining_po_balance=remaining_balance,
        invoice_subtotal=inv.subtotal,
        variance_amount=variance_amount,
        variance_pct=variance_pct,
        within_tolerance=within_tolerance,
        currency_match=currency_match,
        uom_match=uom_match,
        line_comparisons=line_comparisons,
        flags=flags,
    )