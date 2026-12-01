from datetime import date, datetime
from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


"""
Models the Procurement ERP(Enterprise resource planning) database: approved vendors, open purchase orders, line items, and historical invoices (essential for cumulative PO drawdown tracking and duplicate detection).
"""


class Vendor(Base):
    __tablename__ = "vendors"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)  # e.g., "VND-101"
    name: Mapped[str] = mapped_column(String(120), index=True)
    tax_id: Mapped[str] = mapped_column(String(50))
    default_currency: Mapped[str] = mapped_column(String(3), default="USD")
    default_tax_rate: Mapped[float] = mapped_column(Float, default=0.0)
    is_approved: Mapped[bool] = mapped_column(Boolean, default=True)

    purchase_orders: Mapped[list["PurchaseOrder"]] = relationship(back_populates="vendor")
    invoices: Mapped[list["InvoiceRecord"]] = relationship(back_populates="vendor")


class PurchaseOrder(Base):
    __tablename__ = "purchase_orders"

    po_number: Mapped[str] = mapped_column(String(32), primary_key=True)  # e.g., "PO-4092"
    vendor_id: Mapped[str] = mapped_column(ForeignKey("vendors.id"), index=True)
    issued_date: Mapped[date] = mapped_column(Date)
    currency: Mapped[str] = mapped_column(String(3), default="USD")
    total_amount: Mapped[float] = mapped_column(Float)
    status: Mapped[str] = mapped_column(String(20), default="OPEN")  # OPEN, PARTIAL, CLOSED
    is_blanket: Mapped[bool] = mapped_column(Boolean, default=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    vendor: Mapped["Vendor"] = relationship(back_populates="purchase_orders")
    lines: Mapped[list["POLine"]] = relationship(back_populates="purchase_order", cascade="all, delete-orphan")
    invoices: Mapped[list["InvoiceRecord"]] = relationship(back_populates="purchase_order")


class POLine(Base):
    __tablename__ = "po_lines"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    po_number: Mapped[str] = mapped_column(ForeignKey("purchase_orders.po_number"))
    line_no: Mapped[int] = mapped_column(Integer)
    description: Mapped[str] = mapped_column(String(255))
    quantity: Mapped[float] = mapped_column(Float)
    uom: Mapped[str] = mapped_column(String(20), default="UNIT")  # UNIT, BOX, HOUR, RETAINER
    unit_price: Mapped[float] = mapped_column(Float)
    line_total: Mapped[float] = mapped_column(Float)

    purchase_order: Mapped["PurchaseOrder"] = relationship(back_populates="lines")


class InvoiceRecord(Base):
    """Historical & processed invoices stored in ERP for drawdown and duplicate checks."""
    __tablename__ = "invoice_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    invoice_number: Mapped[str] = mapped_column(String(64), index=True)
    vendor_id: Mapped[str] = mapped_column(ForeignKey("vendors.id"), index=True)
    po_number: Mapped[str | None] = mapped_column(ForeignKey("purchase_orders.po_number"), nullable=True)
    invoice_date: Mapped[date] = mapped_column(Date)
    currency: Mapped[str] = mapped_column(String(3), default="USD")
    subtotal: Mapped[float] = mapped_column(Float)
    tax_amount: Mapped[float] = mapped_column(Float)
    grand_total: Mapped[float] = mapped_column(Float)
    line_fingerprint: Mapped[str] = mapped_column(String(128), index=True)  # Hash of sorted lines for fuzzy dupes
    decision: Mapped[str] = mapped_column(String(20))  # APPROVED, HOLD, REJECTED
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    vendor: Mapped["Vendor"] = relationship(back_populates="invoices")
    purchase_order: Mapped["PurchaseOrder | None"] = relationship(back_populates="invoices")


class PipelineRun(Base):
    """Audit log of every executed invoice run (both walkthroughs & live PDF uploads)."""
    __tablename__ = "pipeline_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    run_source: Mapped[str] = mapped_column(String(20))          # "LIVE_UPLOAD" or "WALKTHROUGH"
    file_or_scenario: Mapped[str] = mapped_column(String(160))
    vendor_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    invoice_number: Mapped[str | None] = mapped_column(String(64), nullable=True)
    po_number: Mapped[str | None] = mapped_column(String(32), nullable=True)
    grand_total: Mapped[float] = mapped_column(Float, default=0.0)
    currency: Mapped[str] = mapped_column(String(3), default="USD")
    decision: Mapped[str] = mapped_column(String(20))            # AUTO_APPROVE, HOLD_FOR_REVIEW, REJECT
    summary_headline: Mapped[str] = mapped_column(String(255))
    total_duration_ms: Mapped[int] = mapped_column(Integer, default=0)
    full_trace_json: Mapped[str] = mapped_column(Text)           # Serialized PipelineWalkthroughResponse
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)