import os
import fitz  # PyMuPDF

OUTPUT_DIR = "sample_invoices"


INVOICES = [
    {
        "filename": "01_happy_path_apex.pdf",
        "lines": [
            "APEX INDUSTRIAL SUPPLY CO.",
            "1420 Foundry Way, Suite 400, Chicago, IL",
            "Tax ID: US-94-3829104",
            "============================================================",
            "TAX INVOICE",
            "Invoice Number : APX-99412",
            "Invoice Date   : 2026-11-18",
            "PO Reference   : PO-8810",
            "Currency       : USD",
            "============================================================",
            "QTY   UOM    DESCRIPTION                           UNIT      TOTAL",
            "------------------------------------------------------------------",
            "20    UNIT   CNC Carbide End Mill Set (12mm)       150.00   3000.00",
            "15    UNIT   Synthetic Coolant Concentrate (5 Gal)  80.00   1200.00",
            "------------------------------------------------------------------",
            "                                        SUBTOTAL :          4200.00",
            "                                        TAX (8%) :           336.00",
            "                                     GRAND TOTAL :          4536.00",
            "============================================================",
            "Payment Terms: Net 30. Thank you for your business.",
        ],
    },
    {
        "filename": "02_partial_po_split_northstar.pdf",
        "lines": [
            "NORTHSTAR LOGISTICS & HARDWARE",
            "890 Industrial Pkwy, Columbus, OH",
            "Tax ID: US-36-7741209",
            "============================================================",
            "COMMERCIAL INVOICE (TRANCHE 2 OF 2)",
            "Invoice Number : NLH-2026-1189",
            "Invoice Date   : 2026-11-21",
            "PO Reference   : PO-4092",
            "Currency       : USD",
            "============================================================",
            "QTY   UOM    DESCRIPTION                           UNIT      TOTAL",
            "------------------------------------------------------------------",
            "40    UNIT   Heavy-Duty Pallet Racking Upright     100.00   4000.00",
            "1     UNIT   Expedited LTL Liftgate Freight        500.00    500.00",
            "------------------------------------------------------------------",
            "                                        SUBTOTAL :          4500.00",
            "                                        TAX (0%) :             0.00",
            "                                     GRAND TOTAL :          4500.00",
            "============================================================",
            "Note: Balance shipment against PO-4092.",
        ],
    },
    {
        "filename": "03_silent_duplicate_vanguard.pdf",
        "lines": [
            "VANGUARD CLOUD SYSTEMS",
            "500 Howard St, Floor 9, San Francisco, CA",
            "Tax ID: US-82-1904412",
            "============================================================",
            "RE-ISSUED STATEMENT / INVOICE",
            "Invoice Number : INV-8821-R",
            "Invoice Date   : 2026-11-24",
            "PO Reference   : PO-7340",
            "Currency       : USD",
            "============================================================",
            "QTY   UOM    DESCRIPTION                           UNIT      TOTAL",
            "------------------------------------------------------------------",
            "3     UNIT   Dedicated Kubernetes Cluster Node     1140.00  3420.00",
            "             (Annual Subscription)",
            "------------------------------------------------------------------",
            "                                        SUBTOTAL :          3420.00",
            "                                        TAX (0%) :             0.00",
            "                                     GRAND TOTAL :          3420.00",
            "============================================================",
            "Remit via ACH to Vanguard Cloud Systems.",
        ],
    },
    {
        "filename": "04_implicit_po_embedded_tax_meridian.pdf",
        "lines": [
            "MERIDIAN BRAND STUDIO",
            "214 Mercer Street, Suite 3B, New York, NY",
            "GSTIN / Tax ID: IN-29AABCM4821F1Z5",
            "============================================================",
            "TAX INVOICE",
            "Invoice Number : MBS/26-27/084",
            "Invoice Date   : 2026-11-20",
            "PO Reference   : N/A (Verbal / Blanket Retainer)",
            "Currency       : USD",
            "============================================================",
            "QTY   UOM       DESCRIPTION                        UNIT      TOTAL",
            "------------------------------------------------------------------",
            "1     RETAINER  Q4 Brand & Growth Marketing       11800.00 11800.00",
            "                Retainer (Inclusive of 18% GST)",
            "------------------------------------------------------------------",
            "                   GRAND TOTAL (INCL. 18% GST) :           11800.00",
            "============================================================",
            "Note: Total amount above is inclusive of 18% GST.",
        ],
    },
    {
        "filename": "05_uom_trap_europrecision.pdf",
        "lines": [
            "EUROPRECISION COMPONENTS GMBH",
            "Industriestrasse 44, 70565 Stuttgart, Germany",
            "VAT ID: DE-298410293",
            "============================================================",
            "EXPORT INVOICE",
            "Invoice Number : EPC-44019",
            "Invoice Date   : 2026-11-25",
            "PO Reference   : PO-6190",
            "Currency       : USD",
            "============================================================",
            "QTY   UOM    DESCRIPTION                           UNIT      TOTAL",
            "------------------------------------------------------------------",
            "500   UNIT   M8 Titanium Flange Bolt (Pack of 50)   10.00   5000.00",
            "------------------------------------------------------------------",
            "                                        SUBTOTAL :          5000.00",
            "                                        TAX (0%) :             0.00",
            "                                     GRAND TOTAL :          5000.00",
            "============================================================",
            "Incoterms: DDP. All prices in USD.",
        ],
    },
]


def generate_all():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    for inv in INVOICES:
        doc = fitz.open()
        page = doc.new_page(width=595, height=842)  # A4 portrait
        y = 56
        for line in inv["lines"]:
            page.insert_text((45, y), line, fontsize=10.5, fontname="cour")
            y += 20
        out_path = os.path.join(OUTPUT_DIR, inv["filename"])
        doc.save(out_path)
        doc.close()
        print(f"Created: {out_path}")


if __name__ == "__main__":
    generate_all()