import hashlib
from datetime import date
from sqlalchemy.orm import Session
from app.models import InvoiceRecord, POLine, PurchaseOrder, Vendor


def _make_fingerprint(items: list[tuple[str, float, float]]) -> str:
    """Matches compute_line_fingerprint() in matcher.py for historical invoice records."""
    canonical = sorted(
        f"{desc.strip().lower()}:{round(qty, 2)}:{round(price, 2)}"
        for desc, qty, price in items
    )
    return hashlib.sha256("|".join(canonical).encode("utf-8")).hexdigest()[:16]


def seed_database(db: Session) -> None:
    """Idempotently seeds the ERP database with vendors, POs, and prior invoices."""
    if db.query(Vendor).first():
        return

    # 1. Vendors (Approved Vendor Master)
    vendors = [
        Vendor(
            id="VND-101",
            name="Apex Industrial Supply Co.",
            tax_id="US-94-3829104",
            default_currency="USD",
            default_tax_rate=0.08,
            is_approved=True,
        ),
        Vendor(
            id="VND-102",
            name="Northstar Logistics & Hardware",
            tax_id="US-36-7741209",
            default_currency="USD",
            default_tax_rate=0.00,
            is_approved=True,
        ),
        Vendor(
            id="VND-103",
            name="Vanguard Cloud Systems",
            tax_id="US-82-1904412",
            default_currency="USD",
            default_tax_rate=0.00,
            is_approved=True,
        ),
        Vendor(
            id="VND-104",
            name="Meridian Brand Studio",
            tax_id="IN-29AABCM4821F1Z5",
            default_currency="USD",
            default_tax_rate=0.18,
            is_approved=True,
        ),
        Vendor(
            id="VND-105",
            name="EuroPrecision Components GmbH",
            tax_id="DE-298410293",
            default_currency="USD",
            default_tax_rate=0.00,
            is_approved=True,
        ),
    ]
    db.add_all(vendors)
    db.flush()

    # 2. Purchase Orders & Line Items
    pos = [
        # Scenario 1: Happy Path PO
        PurchaseOrder(
            po_number="PO-8810",
            vendor_id="VND-101",
            issued_date=date(2026, 11, 2),
            currency="USD",
            total_amount=4200.00,
            status="OPEN",
            lines=[
                POLine(
                    line_no=1,
                    description="CNC Carbide End Mill Set (12mm)",
                    quantity=20,
                    uom="UNIT",
                    unit_price=150.00,
                    line_total=3000.00,
                ),
                POLine(
                    line_no=2,
                    description="Synthetic Coolant Concentrate (5 Gal)",
                    quantity=15,
                    uom="UNIT",
                    unit_price=80.00,
                    line_total=1200.00,
                ),
            ],
        ),
        # Scenario 2: Partial Shipment Split PO ($10,000 total; $6,000 already billed)
        PurchaseOrder(
            po_number="PO-4092",
            vendor_id="VND-102",
            issued_date=date(2026, 10, 18),
            currency="USD",
            total_amount=10000.00,
            status="PARTIAL",
            notes="2-tranche delivery schedule. Freight included in unit price.",
            lines=[
                POLine(
                    line_no=1,
                    description="Heavy-Duty Pallet Racking Upright",
                    quantity=100,
                    uom="UNIT",
                    unit_price=100.00,
                    line_total=10000.00,
                ),
            ],
        ),
        # Scenario 3: PO for Silent Duplicate Test
        PurchaseOrder(
            po_number="PO-7340",
            vendor_id="VND-103",
            issued_date=date(2026, 10, 28),
            currency="USD",
            total_amount=3420.00,
            status="CLOSED",
            lines=[
                POLine(
                    line_no=1,
                    description="Dedicated Kubernetes Cluster Node (Annual)",
                    quantity=3,
                    uom="UNIT",
                    unit_price=1140.00,
                    line_total=3420.00,
                ),
            ],
        ),
        # Scenario 4: Open Retainer PO (No explicit PO number printed on vendor's scanned PDF)
        PurchaseOrder(
            po_number="PO-5501",
            vendor_id="VND-104",
            issued_date=date(2026, 11, 1),
            currency="USD",
            total_amount=10000.00,
            status="OPEN",
            is_blanket=True,
            notes="Q4 Brand & Demand Gen Retainer ($10,000 base + applicable tax).",
            lines=[
                POLine(
                    line_no=1,
                    description="Q4 Brand & Growth Marketing Retainer",
                    quantity=1,
                    uom="RETAINER",
                    unit_price=10000.00,
                    line_total=10000.00,
                ),
            ],
        ),
        # Scenario 5: Unit-of-Measure (BOX vs UNIT) Trap PO
        PurchaseOrder(
            po_number="PO-6190",
            vendor_id="VND-105",
            issued_date=date(2026, 11, 10),
            currency="USD",
            total_amount=5000.00,
            status="OPEN",
            lines=[
                POLine(
                    line_no=1,
                    description="M8 Titanium Flange Bolt (Pack of 50)",
                    quantity=500,
                    uom="BOX",
                    unit_price=10.00,
                    line_total=5000.00,
                ),
            ],
        ),
    ]
    db.add_all(pos)
    db.flush()

    # 3. Historical Invoices (Drives Cumulative Drawdown & Fuzzy Duplicate Detection)
    historical_invoices = [
        # Prior Invoice #1 for Scenario 2 (60 of 100 units already approved on PO-4092)
        InvoiceRecord(
            invoice_number="NLH-2026-1104",
            vendor_id="VND-102",
            po_number="PO-4092",
            invoice_date=date(2026, 11, 4),
            currency="USD",
            subtotal=6000.00,
            tax_amount=0.00,
            grand_total=6000.00,
            line_fingerprint=_make_fingerprint([("Heavy-Duty Pallet Racking Upright", 60, 100.00)]),
            decision="APPROVED",
        ),
        # Prior Invoice #2 for Scenario 3 (Original invoice INV-8821 already paid)
        InvoiceRecord(
            invoice_number="INV-8821",
            vendor_id="VND-103",
            po_number="PO-7340",
            invoice_date=date(2026, 11, 5),
            currency="USD",
            subtotal=3420.00,
            tax_amount=0.00,
            grand_total=3420.00,
            line_fingerprint=_make_fingerprint([("Dedicated Kubernetes Cluster Node (Annual)", 3, 1140.00)]),
            decision="APPROVED",
        ),
    ]
    db.add_all(historical_invoices)
    db.commit()


# ==============================================================================
# SIMULATED WALKTHROUGH SCENARIOS (Stage 1 Extraction Fixtures)
# ==============================================================================
SCENARIO_FIXTURES: dict[str, dict] = {
    "happy-path": {
        "title": "01. Clean Native PDF (Happy Path)",
        "subtitle": "Machine-readable PDF • Exact PO match • Zero variance -> Auto-Approve",
        "document_preview_url": "/invoices/happy-path.svg",
        "extraction": {
            "source_type": "NATIVE_PDF",
            "ocr_skew_degrees": 0.0,
            "extraction_ms": 115,
            "vendor_name": {
                "value": "Apex Industrial Supply Co.",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 8, "y": 8, "width": 42, "height": 5},
            },
            "invoice_number": {
                "value": "APX-99412",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 68, "y": 9, "width": 22, "height": 4},
            },
            "invoice_date": {
                "value": "2026-11-18",
                "confidence": 0.98,
                "bbox": {"page": 1, "x": 68, "y": 14, "width": 22, "height": 3.5},
            },
            "po_number": {
                "value": "PO-8810",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 68, "y": 18.5, "width": 22, "height": 3.5},
            },
            "currency": {
                "value": "USD",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 75, "y": 72, "width": 10, "height": 3},
            },
            "subtotal": {
                "value": 4200.00,
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 72, "y": 72, "width": 18, "height": 3.5},
            },
            "tax_amount": {
                "value": 336.00,
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 72, "y": 76.5, "width": 18, "height": 3.5},
            },
            "tax_embedded": False,
            "grand_total": {
                "value": 4536.00,
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 70, "y": 82, "width": 20, "height": 4.5},
            },
            "line_items": [
                {
                    "description": "CNC Carbide End Mill Set (12mm)",
                    "quantity": 20,
                    "uom": "UNIT",
                    "unit_price": 150.00,
                    "line_total": 3000.00,
                    "confidence": 0.99,
                    "bbox": {"page": 1, "x": 8, "y": 40, "width": 82, "height": 5},
                },
                {
                    "description": "Synthetic Coolant Concentrate (5 Gal)",
                    "quantity": 15,
                    "uom": "UNIT",
                    "unit_price": 80.00,
                    "line_total": 1200.00,
                    "confidence": 0.99,
                    "bbox": {"page": 1, "x": 8, "y": 46, "width": 82, "height": 5},
                },
            ],
        },
    },
    "partial-po-split": {
        "title": "02. Edge Case: Partial PO Split + Uncontracted Freight",
        "subtitle": "2nd tranche on PO-4092 ($6k already billed) + $500 extra freight -> Hold",
        "document_preview_url": "/invoices/partial-po-split.svg",
        "extraction": {
            "source_type": "SCANNED_OCR",
            "ocr_skew_degrees": 1.4,
            "extraction_ms": 640,
            "vendor_name": {
                "value": "Northstar Logistics & Hardware",
                "confidence": 0.96,
                "bbox": {"page": 1, "x": 8, "y": 7, "width": 46, "height": 5},
            },
            "invoice_number": {
                "value": "NLH-2026-1189",
                "confidence": 0.95,
                "bbox": {"page": 1, "x": 66, "y": 8, "width": 24, "height": 4},
            },
            "invoice_date": {
                "value": "2026-11-21",
                "confidence": 0.94,
                "bbox": {"page": 1, "x": 66, "y": 13, "width": 24, "height": 3.5},
            },
            "po_number": {
                "value": "PO-4092",
                "confidence": 0.97,
                "bbox": {"page": 1, "x": 66, "y": 17.5, "width": 24, "height": 3.5},
            },
            "currency": {
                "value": "USD",
                "confidence": 0.98,
                "bbox": {"page": 1, "x": 74, "y": 73, "width": 10, "height": 3},
            },
            "subtotal": {
                "value": 4500.00,
                "confidence": 0.96,
                "bbox": {"page": 1, "x": 72, "y": 73, "width": 18, "height": 3.5},
            },
            "tax_amount": {
                "value": 0.00,
                "confidence": 0.95,
                "bbox": {"page": 1, "x": 72, "y": 77, "width": 18, "height": 3.5},
            },
            "tax_embedded": False,
            "grand_total": {
                "value": 4500.00,
                "confidence": 0.97,
                "bbox": {"page": 1, "x": 70, "y": 82, "width": 20, "height": 4.5},
            },
            "line_items": [
                {
                    "description": "Heavy-Duty Pallet Racking Upright",
                    "quantity": 40,
                    "uom": "UNIT",
                    "unit_price": 100.00,
                    "line_total": 4000.00,
                    "confidence": 0.96,
                    "bbox": {"page": 1, "x": 8, "y": 40, "width": 82, "height": 5},
                },
                {
                    "description": "Expedited LTL Liftgate Freight Surcharge",
                    "quantity": 1,
                    "uom": "UNIT",
                    "unit_price": 500.00,
                    "line_total": 500.00,
                    "confidence": 0.91,
                    "bbox": {"page": 1, "x": 8, "y": 46, "width": 82, "height": 5},
                },
            ],
        },
    },
    "silent-duplicate": {
        "title": "03. Edge Case: Silent Re-Issued Duplicate",
        "subtitle": "Suffix altered to INV-8821-R with new date, but identical line hash -> Reject",
        "document_preview_url": "/invoices/silent-duplicate.svg",
        "extraction": {
            "source_type": "NATIVE_PDF",
            "ocr_skew_degrees": 0.0,
            "extraction_ms": 105,
            "vendor_name": {
                "value": "Vanguard Cloud Systems",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 8, "y": 8, "width": 44, "height": 5},
            },
            "invoice_number": {
                "value": "INV-8821-R",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 68, "y": 9, "width": 22, "height": 4},
            },
            "invoice_date": {
                "value": "2026-11-24",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 68, "y": 14, "width": 22, "height": 3.5},
            },
            "po_number": {
                "value": "PO-7340",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 68, "y": 18.5, "width": 22, "height": 3.5},
            },
            "currency": {
                "value": "USD",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 74, "y": 73, "width": 10, "height": 3},
            },
            "subtotal": {
                "value": 3420.00,
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 72, "y": 73, "width": 18, "height": 3.5},
            },
            "tax_amount": {
                "value": 0.00,
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 72, "y": 77, "width": 18, "height": 3.5},
            },
            "tax_embedded": False,
            "grand_total": {
                "value": 3420.00,
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 70, "y": 82, "width": 20, "height": 4.5},
            },
            "line_items": [
                {
                    "description": "Dedicated Kubernetes Cluster Node (Annual)",
                    "quantity": 3,
                    "uom": "UNIT",
                    "unit_price": 1140.00,
                    "line_total": 3420.00,
                    "confidence": 0.99,
                    "bbox": {"page": 1, "x": 8, "y": 42, "width": 82, "height": 5},
                },
            ],
        },
    },
    "implicit-po-embedded-tax": {
        "title": "04. Edge Case: Missing PO + Embedded 18% Tax",
        "subtitle": "Scanned PDF • Back-calculates $11.8k inclusive total -> Heuristic PO match -> Hold",
        "document_preview_url": "/invoices/implicit-po.svg",
        "extraction": {
            "source_type": "SCANNED_OCR",
            "ocr_skew_degrees": 2.3,
            "extraction_ms": 790,
            "vendor_name": {
                "value": "Meridian Brand Studio",
                "confidence": 0.93,
                "bbox": {"page": 1, "x": 8, "y": 8, "width": 40, "height": 5},
            },
            "invoice_number": {
                "value": "MBS/26-27/084",
                "confidence": 0.89,
                "bbox": {"page": 1, "x": 65, "y": 9, "width": 25, "height": 4},
            },
            "invoice_date": {
                "value": "2026-11-20",
                "confidence": 0.92,
                "bbox": {"page": 1, "x": 65, "y": 14, "width": 25, "height": 3.5},
            },
            "po_number": {
                "value": None,
                "confidence": 0.95,
                "bbox": None,
            },
            "currency": {
                "value": "USD",
                "confidence": 0.94,
                "bbox": {"page": 1, "x": 74, "y": 78, "width": 10, "height": 3},
            },
            "subtotal": {
                "value": 10000.00,
                "confidence": 0.86,
                "bbox": {"page": 1, "x": 70, "y": 44, "width": 20, "height": 5},
            },
            "tax_amount": {
                "value": 1800.00,
                "confidence": 0.86,
                "bbox": {"page": 1, "x": 70, "y": 44, "width": 20, "height": 5},
            },
            "tax_embedded": True,
            "grand_total": {
                "value": 11800.00,
                "confidence": 0.95,
                "bbox": {"page": 1, "x": 70, "y": 80, "width": 20, "height": 4.5},
            },
            "line_items": [
                {
                    "description": "Q4 Brand & Growth Marketing Retainer (Incl. 18% GST)",
                    "quantity": 1,
                    "uom": "RETAINER",
                    "unit_price": 10000.00,
                    "line_total": 10000.00,
                    "confidence": 0.87,
                    "bbox": {"page": 1, "x": 8, "y": 42, "width": 82, "height": 6},
                },
            ],
        },
    },
    "uom-mismatch-trap": {
        "title": "05. Edge Case: Unit-of-Measure (BOX vs UNIT) Trap",
        "subtitle": "500 x $10 = $5,000 matches PO math, but bills single UNITs instead of BOXes -> Hold",
        "document_preview_url": "/invoices/uom-trap.svg",
        "extraction": {
            "source_type": "NATIVE_PDF",
            "ocr_skew_degrees": 0.0,
            "extraction_ms": 120,
            "vendor_name": {
                "value": "EuroPrecision Components GmbH",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 8, "y": 8, "width": 48, "height": 5},
            },
            "invoice_number": {
                "value": "EPC-44019",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 68, "y": 9, "width": 22, "height": 4},
            },
            "invoice_date": {
                "value": "2026-11-25",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 68, "y": 14, "width": 22, "height": 3.5},
            },
            "po_number": {
                "value": "PO-6190",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 68, "y": 18.5, "width": 22, "height": 3.5},
            },
            "currency": {
                "value": "USD",
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 74, "y": 73, "width": 10, "height": 3},
            },
            "subtotal": {
                "value": 5000.00,
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 72, "y": 73, "width": 18, "height": 3.5},
            },
            "tax_amount": {
                "value": 0.00,
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 72, "y": 77, "width": 18, "height": 3.5},
            },
            "tax_embedded": False,
            "grand_total": {
                "value": 5000.00,
                "confidence": 0.99,
                "bbox": {"page": 1, "x": 70, "y": 82, "width": 20, "height": 4.5},
            },
            "line_items": [
                {
                    "description": "M8 Titanium Flange Bolt (Pack of 50)",
                    "quantity": 500,
                    "uom": "UNIT",
                    "unit_price": 10.00,
                    "line_total": 5000.00,
                    "confidence": 0.98,
                    "bbox": {"page": 1, "x": 8, "y": 42, "width": 82, "height": 5},
                },
            ],
        },
    },
}