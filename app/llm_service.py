import base64
import time
import fitz  # PyMuPDF
from langchain.chat_models import init_chat_model
from langchain_core.messages import HumanMessage, SystemMessage
from pydantic import BaseModel, Field

from app.config import settings
from app.schema import (
    ExtractedField,
    ExtractedLineItem,
    ExtractionPayload,
    FinalDecisionResult,
    POMatchStageResult,
    ValidationStageResult,
)

# --- Structured Output Schemas for LangChain ---
class _LLMLineItem(BaseModel):
    description: str
    quantity: float
    uom: str = Field(default="UNIT", description="Normalized UOM: UNIT, BOX, HOUR, or RETAINER")
    unit_price: float
    line_total: float
    confidence: float = Field(ge=0.0, le=1.0)


class _LLMExtractionOutput(BaseModel):
    vendor_name: str | None
    vendor_confidence: float = Field(ge=0.0, le=1.0)
    invoice_number: str | None
    invoice_number_confidence: float = Field(ge=0.0, le=1.0)
    invoice_date: str | None = Field(description="ISO-8601 YYYY-MM-DD format")
    date_confidence: float = Field(ge=0.0, le=1.0)
    po_number: str | None = Field(description="Explicit PO reference if present, else null")
    po_confidence: float = Field(ge=0.0, le=1.0)
    currency: str = Field(default="USD", description="3-letter ISO currency code")
    subtotal: float
    tax_amount: float
    tax_embedded: bool = Field(description="True if tax was bundled inside line prices and back-calculated")
    grand_total: float
    totals_confidence: float = Field(ge=0.0, le=1.0)
    line_items: list[_LLMLineItem]


class _LLMDecisionOutput(BaseModel):
    decision: str = Field(description="One of: AUTO_APPROVE, HOLD_FOR_REVIEW, REJECT")
    confidence: float = Field(ge=0.0, le=1.0)
    summary_headline: str
    reasoning_steps: list[str]
    recommended_action: str
    draft_communication: str | None = None




def _get_chat_model(temperature: float = 0.1, vision: bool = False):
    if not settings.GROQ_API_KEY:
        raise RuntimeError("Missing GROQ_API_KEY in Invoice Analyser/.env")
    model_name = settings.LLM_VISION_MODEL if vision else settings.LLM_TEXT_MODEL
    return init_chat_model(
        model=model_name,
        temperature=temperature,
        api_key=settings.GROQ_API_KEY,
    )

def extract_invoice_with_llm(pdf_bytes: bytes) -> ExtractionPayload:
    """Stage 1: Triages native PDF text vs scanned image pages and extracts via LangChain."""
    start = time.perf_counter()
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")

    extracted_text = "\n".join(page.get_text("text") for page in doc).strip()
    is_native = len(extracted_text) > 40

    system_msg = SystemMessage(
        content=(
            "You are an Accounts Payable extraction engine. Extract all invoice fields accurately. "
            "Normalize dates to YYYY-MM-DD and currency to 3-letter ISO codes (e.g., USD, EUR, INR). "
            "If tax is embedded/inclusive inside a line item, set tax_embedded=true and separate base subtotal from tax_amount. "
            "Assign honest confidence scores (0.0 to 1.0) per field."
        )
    )

    if is_native:
        source_type = "NATIVE_PDF"
        human_msg = HumanMessage(content=f"Extract structured data from this invoice text:\n\n{extracted_text}")
    else:
        source_type = "SCANNED_OCR"
        # Standard LangChain multimodal image content blocks (works across Gemma 4, Gemini, GPT-4o, Claude)
        content_blocks: list[dict] = [
            {"type": "text", "text": "Extract structured data from these scanned invoice page images:"}
        ]
        for page in doc[:2]:
            pix = page.get_pixmap(dpi=150)
            b64_img = base64.b64encode(pix.tobytes("png")).decode("utf-8")
            content_blocks.append(
                {
                    "type": "image_url",
                    "image_url": {"url": f"data:image/png;base64,{b64_img}"},
                }
            )
        human_msg = HumanMessage(content=content_blocks)

    structured_llm = _get_chat_model(temperature=0.1,vision=not is_native).with_structured_output(_LLMExtractionOutput)
    parsed: _LLMExtractionOutput = structured_llm.invoke([system_msg, human_msg])

    duration_ms = max(1, int((time.perf_counter() - start) * 1000))

    return ExtractionPayload(
        source_type=source_type,
        ocr_skew_degrees=0.0,
        extraction_ms=duration_ms,
        vendor_name=ExtractedField(value=parsed.vendor_name, confidence=parsed.vendor_confidence),
        invoice_number=ExtractedField(value=parsed.invoice_number, confidence=parsed.invoice_number_confidence),
        invoice_date=ExtractedField(value=parsed.invoice_date, confidence=parsed.date_confidence),
        po_number=ExtractedField(value=parsed.po_number, confidence=parsed.po_confidence),
        currency=ExtractedField(value=parsed.currency, confidence=0.98),
        subtotal=ExtractedField(value=parsed.subtotal, confidence=parsed.totals_confidence),
        tax_amount=ExtractedField(value=parsed.tax_amount, confidence=parsed.totals_confidence),
        tax_embedded=parsed.tax_embedded,
        grand_total=ExtractedField(value=parsed.grand_total, confidence=parsed.totals_confidence),
        line_items=[
            ExtractedLineItem(
                description=li.description,
                quantity=li.quantity,
                uom=li.uom,
                unit_price=li.unit_price,
                line_total=li.line_total,
                confidence=li.confidence,
            )
            for li in parsed.line_items
        ],
    )


def reason_decision_with_llm(
    extraction: ExtractionPayload,
    validation: ValidationStageResult,
    match: POMatchStageResult,
) -> FinalDecisionResult:
    """Stage 4: Uses LangChain structured output to synthesize an audit decision & vendor email."""
    start = time.perf_counter()

    context = {
        "extraction_source": extraction.source_type,
        "tax_embedded": extraction.tax_embedded,
        "validation_passed": validation.is_valid,
        "validation_checks": [c.model_dump() for c in validation.checks],
        "po_match": match.model_dump(),
    }

    system_msg = SystemMessage(
        content=(
            "You are a senior Accounts Payable controller making a final payment decision. "
            "Rules: "
            "1) If validation_passed is False OR duplicate_detected is True OR vendor_approved is False -> decision MUST be 'REJECT'. "
            "2) If there are ANY flags, UoM mismatches, heuristic PO matches, or tolerance breaches -> decision MUST be 'HOLD_FOR_REVIEW'. "
            "3) Only if validation passed, vendor is approved, EXACT_PO matched, within_tolerance is True, and flags is empty -> 'AUTO_APPROVE'. "
            "Provide concise, audit-ready reasoning_steps and a polite draft_communication email if held or rejected."
        )
    )
    human_msg = HumanMessage(content=f"Evaluate this pipeline evidence and produce the decision:\n\n{context}")

    structured_llm = _get_chat_model(temperature=0.2).with_structured_output(_LLMDecisionOutput)
    parsed: _LLMDecisionOutput = structured_llm.invoke([system_msg, human_msg])

    duration_ms = max(1, int((time.perf_counter() - start) * 1000))
    decision_val = (
        parsed.decision
        if parsed.decision in {"AUTO_APPROVE", "HOLD_FOR_REVIEW", "REJECT"}
        else "HOLD_FOR_REVIEW"
    )

    return FinalDecisionResult(
        duration_ms=duration_ms,
        decision=decision_val,  # type: ignore
        confidence=parsed.confidence,
        summary_headline=parsed.summary_headline,
        reasoning_steps=parsed.reasoning_steps,
        recommended_action=parsed.recommended_action,
        draft_communication=parsed.draft_communication,
    )