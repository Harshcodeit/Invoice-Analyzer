import { useEffect, useState } from "react";
import { fetchErpState } from "../api/invoiceApi";
import { Database, RefreshCw } from "lucide-react";

export default function ErpDatabaseView() {
  const [erp, setErp] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchErpState();
      setErp(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading || !erp) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        Querying SQLite / SQLAlchemy ERP tables...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-600" />
            Live SQLAlchemy Procurement Database (`ap_procurement.db`)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Stage 3 queries these exact relational tables deterministically—zero
            LLM involvement.
          </p>
        </div>
        <button
          onClick={loadData}
          className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Tables
        </button>
      </div>

      {/* Table 1: Purchase Orders */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 font-semibold text-sm text-slate-800">
          1. Purchase Orders & Line Items (`purchase_orders` + `po_lines`)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="p-3">PO Number</th>
                <th className="p-3">Vendor ID</th>
                <th className="p-3">Issued</th>
                <th className="p-3">Total Amount</th>
                <th className="p-3">Status</th>
                <th className="p-3">Contracted Line Items</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {erp.purchase_orders.map((po) => (
                <tr key={po.po_number}>
                  <td className="p-3 font-mono font-bold text-indigo-700">
                    {po.po_number}
                  </td>
                  <td className="p-3 font-mono">{po.vendor_id}</td>
                  <td className="p-3">{po.issued_date}</td>
                  <td className="p-3 font-semibold">
                    ${po.total_amount.toLocaleString()} {po.currency}
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded bg-slate-200 font-semibold">
                      {po.status}
                    </span>
                  </td>
                  <td className="p-3 space-y-1">
                    {po.lines.map((l) => (
                      <div
                        key={l.line_no}
                        className="font-mono text-[11px] text-slate-700"
                      >
                        • {l.description}:{" "}
                        <strong>
                          {l.quantity} {l.uom}
                        </strong>{" "}
                        @ ${l.unit_price}
                      </div>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Table 2: Historical Invoices */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 font-semibold text-sm text-slate-800">
          2. Historical Invoice Ledger (`invoice_records` — Used for Drawdown &
          SHA-256 Duplicate Detection)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="p-3">Invoice #</th>
                <th className="p-3">Vendor ID</th>
                <th className="p-3">Linked PO</th>
                <th className="p-3">Date</th>
                <th className="p-3">Subtotal</th>
                <th className="p-3">SHA-256 Line Fingerprint</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {erp.historical_invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="p-3 font-mono font-bold">
                    {inv.invoice_number}
                  </td>
                  <td className="p-3 font-mono">{inv.vendor_id}</td>
                  <td className="p-3 font-mono text-indigo-700">
                    {inv.po_number}
                  </td>
                  <td className="p-3">{inv.invoice_date}</td>
                  <td className="p-3 font-semibold">
                    ${inv.subtotal.toLocaleString()}
                  </td>
                  <td className="p-3 font-mono text-slate-500">
                    {inv.line_fingerprint}
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                      {inv.decision}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Table 3: Approved Vendor Master */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 font-semibold text-sm text-slate-800">
          3. Approved Vendor Master (`vendors`)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="p-3">Vendor ID</th>
                <th className="p-3">Legal Name</th>
                <th className="p-3">Tax ID</th>
                <th className="p-3">Default Currency</th>
                <th className="p-3">Approved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {erp.vendors.map((v) => (
                <tr key={v.id}>
                  <td className="p-3 font-mono">{v.id}</td>
                  <td className="p-3 font-semibold text-slate-800">{v.name}</td>
                  <td className="p-3 font-mono text-slate-500">{v.tax_id}</td>
                  <td className="p-3">{v.currency}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                      {v.is_approved ? "YES" : "NO"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
