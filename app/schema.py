"""
Defines the strict Pydantic v2 models for Stage 1 (Extraction), Stage 2 (Validation), Stage 3 (PO Matching), and Stage 4 (Decision), plus the unified walkthrough trace returned to React.
"""

from datetime import date
from typing import Literal
from pydantic import BaseModel, Field, model_validator


# --- Shared Geometry for Frontend PDF Bounding Box Highlights ---
class BoundingBox(BaseModel):
    page: int = 1
    x: float  # percentage 0-100
    y: float
    width: float
    height: float


# --- STAGE 1: Extraction Schema ---
class ExtractedField(BaseModel):
    value: str | float | None
    confidence: float = Field(ge=0.0, le=1.0)
    bbox: BoundingBox | None = None


class ExtractedLineItem(BaseModel):
    description: str
    quantity: float
    uom: str = "UNIT"
    unit_price: float
    line_total: float
    confidence: float = Field(default=0.95, ge=0.0, le=1.0)
    bbox: BoundingBox | None = None


class ExtractionPayload(BaseModel):
    source_type: Literal["NATIVE_PDF", "SCANNED_OCR"]
    ocr_skew_degrees: float = 0.0
    extraction_ms: int
    vendor_name: ExtractedField
    invoice_number: ExtractedField
    invoice_date: ExtractedField
    po_number: ExtractedField
    currency: ExtractedField
    subtotal: ExtractedField
    tax_amount: ExtractedField
    tax_embedded: bool = False
    grand_total: ExtractedField
    line_items: list[ExtractedLineItem]


# --- STAGE 2: Pydantic Deterministic Validation Schema ---
class ValidationCheck(BaseModel):
    rule_id: str
    label: str
    passed: bool
    severity: Literal["INFO", "WARNING", "ERROR"]
    detail: str


class ValidatedInvoice(BaseModel):
    """Strict normalized model enforced in Stage 2."""
    vendor_name: str = Field(min_length=2)
    invoice_number: str = Field(min_length=1)
    invoice_date: date
    po_number: str | None = None
    currency: str = Field(pattern=r"^[A-Z]{3}$")
    subtotal: float = Field(ge=0)
    tax_amount: float = Field(ge=0)
    grand_total: float = Field(gt=0)
    line_items: list[ExtractedLineItem] = Field(min_length=1)

    @model_validator(mode="after")
    def verify_invoice_math(self) -> "ValidatedInvoice":
        calc_lines = round(sum(item.line_total for item in self.line_items), 2)
        if abs(calc_lines - round(self.subtotal, 2)) > 0.05:
            raise ValueError(
                f"Line items sum (${calc_lines:,.2f}) does not match stated subtotal (${self.subtotal:,.2f})"
            )
        calc_total = round(self.subtotal + self.tax_amount, 2)
        if abs(calc_total - round(self.grand_total, 2)) > 0.05:
            raise ValueError(
                f"Subtotal + Tax (${calc_total:,.2f}) does not match grand total (${self.grand_total:,.2f})"
            )
        return self


class ValidationStageResult(BaseModel):
    duration_ms: int
    is_valid: bool
    checks: list[ValidationCheck]
    normalized_data: ValidatedInvoice | None = None


# --- STAGE 3: SQLAlchemy PO Matching Engine Output ---
class LineComparison(BaseModel):
    invoice_desc: str
    po_desc: str | None
    inv_qty: float
    po_qty: float | None
    inv_uom: str
    po_uom: str | None
    inv_unit_price: float
    po_unit_price: float | None
    inv_total: float
    status: Literal["MATCH", "PRICE_VARIANCE", "QTY_EXCEEDED", "UOM_MISMATCH", "UNCONTRACTED_LINE"]
    note: str


class POMatchStageResult(BaseModel):
    duration_ms: int
    vendor_id: str | None
    vendor_approved: bool
    duplicate_detected: bool
    duplicate_invoice_ref: str | None = None
    match_method: Literal["EXACT_PO", "HEURISTIC_PO", "UNMATCHED"]
    matched_po_number: str | None = None
    po_total_amount: float | None = None
    prior_billed_amount: float = 0.0
    remaining_po_balance: float | None = None
    invoice_subtotal: float
    variance_amount: float | None = None
    variance_pct: float | None = None
    within_tolerance: bool
    currency_match: bool
    uom_match: bool
    line_comparisons: list[LineComparison]
    flags: list[str]


# --- STAGE 4: Reasoned Decision Output ---
class FinalDecisionResult(BaseModel):
    duration_ms: int
    decision: Literal["AUTO_APPROVE", "HOLD_FOR_REVIEW", "REJECT"]
    confidence: float
    summary_headline: str
    reasoning_steps: list[str]
    recommended_action: str
    draft_communication: str | None = None  # E.g., vendor dispute email or ERP posting JSON


# --- Full Walkthrough Response ---
class PipelineWalkthroughResponse(BaseModel):
    scenario_id: str
    title: str
    subtitle: str
    document_preview_url: str
    stage_1_extraction: ExtractionPayload
    stage_2_validation: ValidationStageResult
    stage_3_po_matching: POMatchStageResult
    stage_4_decision: FinalDecisionResult