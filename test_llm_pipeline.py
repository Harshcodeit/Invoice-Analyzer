import fitz  # PyMuPDF
import requests

BASE_URL = "http://127.0.0.1:8000"


def build_sample_pdf(filename: str, as_scanned_image: bool = False) -> str:
    """Generates a realistic vendor invoice PDF (either native text or rasterized scanned image)."""
    doc = fitz.open()
    page = doc.new_page(width=595, height=842)  # A4

    lines = [
        "APEX INDUSTRIAL SUPPLY CO.",
        "1420 Foundry Way, Suite 400",
        "------------------------------------------------------------",
        "INVOICE #: APX-2026-7710",
        "INVOICE DATE: 2026-11-29",
        "PO REFERENCE: PO-8810",
        "CURRENCY: USD",
        "------------------------------------------------------------",
        "QTY   UOM    DESCRIPTION                           UNIT      TOTAL",
        "20    UNIT   CNC Carbide End Mill Set (12mm)       150.00   3000.00",
        "15    UNIT   Synthetic Coolant Concentrate (5 Gal)  80.00   1200.00",
        "------------------------------------------------------------",
        "SUBTOTAL:   4200.00",
        "TAX (8%):    336.00",
        "GRAND TOTAL: 4536.00",
    ]

    y = 60
    for line in lines:
        page.insert_text((50, y), line, fontsize=11, fontname="cour")
        y += 22

    if not as_scanned_image:
        doc.save(filename)
        doc.close()
        return filename

    # Convert the page into a flat PNG image and embed it into a new PDF (simulating a scanner)
    pix = page.get_pixmap(dpi=150)
    img_bytes = pix.tobytes("png")
    doc.close()

    scanned_doc = fitz.open()
    s_page = scanned_doc.new_page(width=595, height=842)
    s_page.insert_image(s_page.rect, stream=img_bytes)
    scanned_doc.save(filename)
    scanned_doc.close()
    return filename


def run_test(pdf_path: str):
    print(f"\n{'='*60}\nTesting Live Pipeline with: {pdf_path}\n{'='*60}")
    with open(pdf_path, "rb") as f:
        resp = requests.post(
            f"{BASE_URL}/api/analyze-pdf",
            files={"file": (pdf_path, f, "application/pdf")},
            timeout=60,
        )

    print(f"HTTP Status: {resp.status_code}")
    if resp.status_code != 200:
        print("Error Detail:", resp.text)
        return

    data = resp.json()
    s1 = data["stage_1_extraction"]
    s2 = data["stage_2_validation"]
    s3 = data["stage_3_po_matching"]
    s4 = data["stage_4_decision"]

    print(f"[Stage 1 - Extraction] Type: {s1['source_type']} | Time: {s1['extraction_ms']}ms")
    print(f"  Vendor: {s1['vendor_name']['value']} | Inv#: {s1['invoice_number']['value']} | PO: {s1['po_number']['value']} | Total: {s1['grand_total']['value']}")
    print(f"[Stage 2 - Pydantic]   Valid: {s2['is_valid']} | Time: {s2['duration_ms']}ms")
    print(f"[Stage 3 - SQLAlchemy] Method: {s3['match_method']} | Matched PO: {s3['matched_po_number']} | Tolerance OK: {s3['within_tolerance']} | Time: {s3['duration_ms']}ms")
    print(f"[Stage 4 - Decision]   {s4['decision']} ({s4['confidence']:.0%}) | Time: {s4['duration_ms']}ms")
    print(f"  Headline: {s4['summary_headline']}")
    for step in s4["reasoning_steps"]:
        print(f"   - {step}")


if __name__ == "__main__":
    native_pdf = build_sample_pdf("sample_native_invoice.pdf", as_scanned_image=False)
    scanned_pdf = build_sample_pdf("sample_scanned_invoice.pdf", as_scanned_image=True)

    run_test(native_pdf)
    run_test(scanned_pdf)