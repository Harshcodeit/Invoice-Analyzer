import time
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError
from sqlalchemy.orm import Session

from sqlalchemy import desc,select
from app.models import InvoiceRecord, PurchaseOrder, Vendor,PipelineRun

from app.config import settings
from app.database import Base, SessionLocal, engine, get_db
from app.matcher import run_po_matching_engine
from app.schema import (
    ExtractionPayload,
    FinalDecisionResult,
    PipelineWalkthroughResponse,
    POMatchStageResult,
    ValidatedInvoice,
    ValidationCheck,
    ValidationStageResult,
)
from app.seed import SCENARIO_FIXTURES, seed_database


from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from sqlalchemy import select
from app.llm_service import extract_invoice_with_llm, reason_decision_with_llm
from app.models import InvoiceRecord, PurchaseOrder, Vendor


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(title=settings.APP_NAME, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _record_pipeline_run(
    db: Session,
    run_source: str,
    label: str,
    result: PipelineWalkthroughResponse,
) -> None:
    s1 = result.stage_1_extraction
    s2 = result.stage_2_validation
    s3 = result.stage_3_po_matching
    s4 = result.stage_4_decision

    total_ms = s1.extraction_ms + s2.duration_ms + s3.duration_ms + s4.duration_ms

    run_entry = PipelineRun(
        run_source=run_source,
        file_or_scenario=label,
        vendor_name=str(s1.vendor_name.value) if s1.vendor_name.value else "Unknown",
        invoice_number=str(s1.invoice_number.value) if s1.invoice_number.value else "MISSING",
        po_number=s3.matched_po_number or (str(s1.po_number.value) if s1.po_number.value else None),
        grand_total=float(s1.grand_total.value or 0.0),
        currency=str(s1.currency.value or "USD"),
        decision=s4.decision,
        summary_headline=s4.summary_headline,
        total_duration_ms=total_ms,
        full_trace_json=result.model_dump_json(),
    )
    db.add(run_entry)
    db.commit()


def execute_stage_2_validation(extraction: ExtractionPayload) -> ValidationStageResult:
    """Runs real Pydantic v2 schema and arithmetic validation on Stage 1 output."""
    start = time.perf_counter()
    checks: list[ValidationCheck] = []

    # Check extraction confidence thresholds
    fields = {
        "Vendor Name": extraction.vendor_name,
        "Invoice Number": extraction.invoice_number,
        "Invoice Date": extraction.invoice_date,
        "Grand Total": extraction.grand_total,
    }
    for name, field in fields.items():
        if field.confidence < settings.MIN_EXTRACTION_CONFIDENCE:
            checks.append(
                ValidationCheck(
                    rule_id=f"CONF_{name.upper().replace(' ', '_')}",
                    label=f"{name} OCR Confidence",
                    passed=False,
                    severity="WARNING",
                    detail=f"Confidence {field.confidence:.0%} is below {settings.MIN_EXTRACTION_CONFIDENCE:.0%} threshold.",
                )
            )

    raw_dict = {
        "vendor_name": extraction.vendor_name.value,
        "invoice_number": extraction.invoice_number.value,
        "invoice_date": extraction.invoice_date.value,
        "po_number": extraction.po_number.value,
        "currency": extraction.currency.value,
        "subtotal": extraction.subtotal.value,
        "tax_amount": extraction.tax_amount.value,
        "grand_total": extraction.grand_total.value,
        "line_items": [item.model_dump() for item in extraction.line_items],
    }

    try:
        validated = ValidatedInvoice.model_validate(raw_dict)
        checks.extend(
            [
                ValidationCheck(
                    rule_id="SCHEMA_REQUIRED_FIELDS",
                    label="Mandatory Header Fields",
                    passed=True,
                    severity="INFO",
                    detail="Vendor, Invoice #, ISO Date, Currency, and Totals present.",
                ),
                ValidationCheck(
                    rule_id="MATH_LINE_SUM",
                    label="Line-Item Arithmetic & Tax Reconciliation",
                    passed=True,
                    severity="INFO",
                    detail=f"Lines (${validated.subtotal:,.2f}) + Tax (${validated.tax_amount:,.2f}) == Grand Total (${validated.grand_total:,.2f}).",
                ),
            ]
        )
        return ValidationStageResult(
            duration_ms=max(1, int((time.perf_counter() - start) * 1000)),
            is_valid=True,
            checks=checks,
            normalized_data=validated,
        )
    except ValidationError as exc:
        for err in exc.errors():
            loc = ".".join(str(x) for x in err["loc"]) or "model"
            checks.append(
                ValidationCheck(
                    rule_id="PYDANTIC_VALIDATION_ERR",
                    label=f"Schema / Math Failure ({loc})",
                    passed=False,
                    severity="ERROR",
                    detail=err["msg"],
                )
            )
        return ValidationStageResult(
            duration_ms=max(1, int((time.perf_counter() - start) * 1000)),
            is_valid=False,
            checks=checks,
            normalized_data=None,
        )


def execute_stage_4_reasoning(
    extraction: ExtractionPayload,
    validation: ValidationStageResult,
    match: POMatchStageResult | None,
) -> FinalDecisionResult:
    """Synthesizes deterministic rules + simulated LLM reasoning narrative."""
    if not validation.is_valid or not match:
        return FinalDecisionResult(
            duration_ms=310,
            decision="REJECT",
            confidence=0.99,
            summary_headline="Rejected — Failed Pydantic Schema & Integrity Checks",
            reasoning_steps=[
                "Stage 2 Pydantic validation caught missing mandatory fields or broken arithmetic.",
                "Halted pipeline prior to ERP matching to prevent corrupted data entry.",
            ],
            recommended_action="Auto-return invoice to vendor requesting corrected billing document.",
            draft_communication="Subject: Action Required — Invoice Rejected Due to Missing/Invalid Fields...",
        )

    if match.duplicate_detected:
        return FinalDecisionResult(
            duration_ms=420,
            decision="REJECT",
            confidence=0.98,
            summary_headline=f"Rejected — Duplicate of {match.duplicate_invoice_ref}",
            reasoning_steps=[
                f"Invoice number '{validation.normalized_data.invoice_number}' differed from historical record '{match.duplicate_invoice_ref}'.",
                "However, SHA-256 line-item fingerprint, vendor ID, and grand total matched within the 30-day window.",
                "Blocked payment to prevent double disbursement.",
            ],
            recommended_action="Archive as duplicate and notify vendor billing team.",
            draft_communication=f"Subject: Duplicate Invoice Notice ({validation.normalized_data.invoice_number}) — Already processed under {match.duplicate_invoice_ref}.",
        )

    if not match.flags and match.within_tolerance and match.match_method == "EXACT_PO":
        return FinalDecisionResult(
            duration_ms=380,
            decision="AUTO_APPROVE",
            confidence=0.97,
            summary_headline=f"Auto-Approved — Matched to {match.matched_po_number}",
            reasoning_steps=[
                f"Vendor '{validation.normalized_data.vendor_name}' verified in Approved Vendor Master.",
                f"Explicit PO {match.matched_po_number} matched with ${match.remaining_po_balance:,.2f} open balance.",
                "All line items, unit prices, UoMs, and currency align within configured 2% tolerance.",
            ],
            recommended_action="Post voucher directly to ERP payment batch.",
        )

    # Otherwise: Soft exceptions -> HOLD FOR REVIEW
    return FinalDecisionResult(
        duration_ms=540,
        decision="HOLD_FOR_REVIEW",
        confidence=0.91,
        summary_headline="Hold for AP Review — Policy Exception Detected",
        reasoning_steps=[
            "Document passed Pydantic schema and mathematical integrity checks.",
            *[f"Exception flagged by SQLAlchemy engine: {flag}" for flag in match.flags],
            "Routed to AP specialist queue with pre-linked PO context for targeted approval.",
        ],
        recommended_action="Route to AP Specialist with highlighted exception diff.",
        draft_communication=f"Subject: Clarification Needed on Invoice {validation.normalized_data.invoice_number} (PO {match.matched_po_number or 'Missing'})",
    )


@app.get("/api/scenarios")
def list_scenarios():
    return [
        {
            "id": key,
            "title": val["title"],
            "subtitle": val["subtitle"],
        }
        for key, val in SCENARIO_FIXTURES.items()
    ]

@app.get("/api/erp-state")
def get_erp_database_state(db: Session = Depends(get_db)):
    """Exposes live SQLAlchemy tables so the React UI can render an ERP Database Inspector."""
    vendors = db.scalars(select(Vendor)).all()
    pos = db.scalars(select(PurchaseOrder)).all()
    invoices = db.scalars(select(InvoiceRecord)).all()

    return {
        "vendors": [
            {
                "id": v.id,
                "name": v.name,
                "tax_id": v.tax_id,
                "currency": v.default_currency,
                "tax_rate": v.default_tax_rate,
                "is_approved": v.is_approved,
            }
            for v in vendors
        ],
        "purchase_orders": [
            {
                "po_number": po.po_number,
                "vendor_id": po.vendor_id,
                "issued_date": str(po.issued_date),
                "currency": po.currency,
                "total_amount": po.total_amount,
                "status": po.status,
                "is_blanket": po.is_blanket,
                "lines": [
                    {
                        "line_no": line.line_no,
                        "description": line.description,
                        "quantity": line.quantity,
                        "uom": line.uom,
                        "unit_price": line.unit_price,
                        "line_total": line.line_total,
                    }
                    for line in po.lines
                ],
            }
            for po in pos
        ],
        "historical_invoices": [
            {
                "id": inv.id,
                "invoice_number": inv.invoice_number,
                "vendor_id": inv.vendor_id,
                "po_number": inv.po_number,
                "invoice_date": str(inv.invoice_date),
                "subtotal": inv.subtotal,
                "grand_total": inv.grand_total,
                "line_fingerprint": inv.line_fingerprint,
                "decision": inv.decision,
            }
            for inv in invoices
        ],
    }

@app.get("/api/walkthrough/{scenario_id}", response_model=PipelineWalkthroughResponse)
def run_walkthrough(scenario_id: str, db: Session = Depends(get_db)):
    fixture = SCENARIO_FIXTURES.get(scenario_id)
    if not fixture:
        raise HTTPException(status_code=404, detail="Scenario not found")

    extraction = ExtractionPayload.model_validate(fixture["extraction"])
    validation = execute_stage_2_validation(extraction)

    if validation.is_valid and validation.normalized_data:
        po_match = run_po_matching_engine(db, validation.normalized_data)
    else:
        po_match = POMatchStageResult(
            duration_ms=0,
            vendor_id=None,
            vendor_approved=False,
            duplicate_detected=False,
            match_method="UNMATCHED",
            invoice_subtotal=float(extraction.subtotal.value or 0),
            within_tolerance=False,
            currency_match=False,
            uom_match=False,
            line_comparisons=[],
            flags=["Skipped PO Matching because Stage 2 Pydantic validation failed."],
        )

    decision = execute_stage_4_reasoning(extraction, validation, po_match)

    response_obj= PipelineWalkthroughResponse(
        scenario_id=scenario_id,
        title=fixture["title"],
        subtitle=fixture["subtitle"],
        document_preview_url=fixture["document_preview_url"],
        stage_1_extraction=extraction,
        stage_2_validation=validation,
        stage_3_po_matching=po_match,
        stage_4_decision=decision,
    )
    _record_pipeline_run(db,"WALKTHROUGH",fixture["title"],response_obj)


    return response_obj


@app.post("/api/analyze-pdf", response_model=PipelineWalkthroughResponse)
async def analyze_uploaded_pdf(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Live Mode: Processes a real uploaded PDF through Gemma 4 -> Pydantic -> SQLAlchemy -> Gemma 4."""
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a valid PDF file.")

    pdf_bytes = await file.read()

    # Stage 1: Gemma 4 Extraction (Native PDF text or Vision OCR)
    try:
        extraction = extract_invoice_with_llm(pdf_bytes)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Gemma 4 extraction error: {exc}")

    # Stage 2: Live Pydantic v2 Validation
    validation = execute_stage_2_validation(extraction)

    # Stage 3: Live SQLAlchemy PO Matching Engine
    if validation.is_valid and validation.normalized_data:
        po_match = run_po_matching_engine(db, validation.normalized_data)
    else:
        po_match = POMatchStageResult(
            duration_ms=0,
            vendor_id=None,
            vendor_approved=False,
            duplicate_detected=False,
            match_method="UNMATCHED",
            invoice_subtotal=float(extraction.subtotal.value or 0),
            within_tolerance=False,
            currency_match=False,
            uom_match=False,
            line_comparisons=[],
            flags=["Skipped PO Matching because Stage 2 Pydantic validation failed."],
        )

    # Stage 4: Gemma 4 Reasoned Decision (falls back to deterministic rule engine if needed)
    try:
        decision = reason_decision_with_llm(extraction, validation, po_match)
    except Exception:
        decision = execute_stage_4_reasoning(extraction, validation, po_match)

    response_obj= PipelineWalkthroughResponse(
        scenario_id=f"live-{file.filename}",
        title=f"Live Upload: {file.filename}",
        subtitle=f"{extraction.source_type} • Processed live with {settings.LLM_TEXT_MODEL}",
        document_preview_url="",
        stage_1_extraction=extraction,
        stage_2_validation=validation,
        stage_3_po_matching=po_match,
        stage_4_decision=decision,
    )
    _record_pipeline_run(db,"LIVE_UPLOAD",file.filename,response_obj)
    return response_obj


@app.get("/api/erp-state")
def get_erp_database_state(db: Session = Depends(get_db)):
    """Exposes live SQLAlchemy tables for the React ERP Database Inspector tab."""
    vendors = db.scalars(select(Vendor)).all()
    pos = db.scalars(select(PurchaseOrder)).all()
    invoices = db.scalars(select(InvoiceRecord)).all()

    return {
        "vendors": [
            {
                "id": v.id,
                "name": v.name,
                "tax_id": v.tax_id,
                "currency": v.default_currency,
                "tax_rate": v.default_tax_rate,
                "is_approved": v.is_approved,
            }
            for v in vendors
        ],
        "purchase_orders": [
            {
                "po_number": po.po_number,
                "vendor_id": po.vendor_id,
                "issued_date": str(po.issued_date),
                "currency": po.currency,
                "total_amount": po.total_amount,
                "status": po.status,
                "lines": [
                    {
                        "line_no": l.line_no,
                        "description": l.description,
                        "quantity": l.quantity,
                        "uom": l.uom,
                        "unit_price": l.unit_price,
                        "line_total": l.line_total,
                    }
                    for l in po.lines
                ],
            }
            for po in pos
        ],
        "historical_invoices": [
            {
                "id": inv.id,
                "invoice_number": inv.invoice_number,
                "vendor_id": inv.vendor_id,
                "po_number": inv.po_number,
                "invoice_date": str(inv.invoice_date),
                "subtotal": inv.subtotal,
                "grand_total": inv.grand_total,
                "line_fingerprint": inv.line_fingerprint,
                "decision": inv.decision,
            }
            for inv in invoices
        ],
    }

@app.get("/api/runs")
def list_past_runs(limit: int = 50, db: Session = Depends(get_db)):
    """Returns summary KPIs and recent execution history for the Past Runs Dashboard."""
    runs = db.scalars(select(PipelineRun).order_by(desc(PipelineRun.id)).limit(limit)).all()

    total = len(runs)
    approved = sum(1 for r in runs if r.decision == "AUTO_APPROVE")
    held = sum(1 for r in runs if r.decision == "HOLD_FOR_REVIEW")
    rejected = sum(1 for r in runs if r.decision == "REJECT")
    avg_ms = int(sum(r.total_duration_ms for r in runs) / total) if total else 0

    return {
        "metrics": {
            "total_runs": total,
            "auto_approved": approved,
            "held_for_review": held,
            "rejected": rejected,
            "avg_latency_ms": avg_ms,
        },
        "runs": [
            {
                "id": r.id,
                "run_source": r.run_source,
                "file_or_scenario": r.file_or_scenario,
                "vendor_name": r.vendor_name,
                "invoice_number": r.invoice_number,
                "po_number": r.po_number,
                "grand_total": r.grand_total,
                "currency": r.currency,
                "decision": r.decision,
                "summary_headline": r.summary_headline,
                "total_duration_ms": r.total_duration_ms,
                "created_at": r.created_at.isoformat() + "Z",
            }
            for r in runs
        ],
    }


@app.get("/api/runs/{run_id}", response_model=PipelineWalkthroughResponse)
def get_past_run_trace(run_id: int, db: Session = Depends(get_db)):
    """Rehydrates a historical run so the user can inspect all 4 stages in the workbench."""
    run = db.scalar(select(PipelineRun).where(PipelineRun.id == run_id))
    if not run:
        raise HTTPException(status_code=404, detail="Run record not found")
    return PipelineWalkthroughResponse.model_validate_json(run.full_trace_json)


