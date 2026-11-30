// import { ScanLine, FileText } from "lucide-react";

// function HighlightWrap({ label, active, children, className = "" }) {
//   return (
//     <div
//       className={`relative transition-all duration-200 rounded-xs ${
//         active
//           ? "ring-2 ring-indigo-500 bg-indigo-500/10 px-1.5 -mx-1.5 py-0.5 -my-0.5"
//           : ""
//       } ${className}`}
//     >
//       {active && (
//         <span className="absolute -top-4 left-0 bg-indigo-600 text-white text-[9px] font-sans font-semibold px-1.5 py-0.2 rounded-xs shadow-2xs z-10 whitespace-nowrap">
//           {label}
//         </span>
//       )}
//       {children}
//     </div>
//   );
// }

// export default function InvoiceDocument({
//   extraction,
//   activeStage,
//   uploadedFileUrl,
// }) {
//   if (!extraction) return null;

//   if (uploadedFileUrl) {
//     return (
//       <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-full min-h-[540px]">
//         <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs">
//           <span className="font-semibold text-slate-700 flex items-center gap-1.5">
//             <FileText className="w-4 h-4 text-indigo-600" />
//             Uploaded PDF Document
//           </span>
//           <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-mono">
//             {extraction.source_type}
//           </span>
//         </div>
//         <iframe
//           src={uploadedFileUrl}
//           title="Uploaded Invoice PDF"
//           className="w-full flex-1 min-h-[500px]"
//         />
//       </div>
//     );
//   }

//   const isScanned = extraction.source_type === "SCANNED_OCR";
//   const showBoxes = activeStage === 1;

//   return (
//     <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
//       {/* Document Top Bar */}
//       <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs">
//         <span className="font-semibold text-slate-700 flex items-center gap-1.5">
//           {isScanned ? (
//             <ScanLine className="w-4 h-4 text-amber-600" />
//           ) : (
//             <FileText className="w-4 h-4 text-indigo-600" />
//           )}
//           {isScanned
//             ? `Scanned Image (${extraction.ocr_skew_degrees}° skew)`
//             : "Native Machine-Readable PDF"}
//         </span>
//         {showBoxes && (
//           <span className="text-indigo-600 font-medium animate-pulse">
//             ● OCR Bounding Boxes Active
//           </span>
//         )}
//       </div>

//       {/* Simulated Paper Invoice Sheet */}
//       <div className="p-5 bg-slate-200/70 flex-1 flex items-center justify-center">
//         <div
//           className="w-full max-w-md bg-white shadow-md border border-slate-300 p-6 font-mono text-xs text-slate-800 flex flex-col justify-between gap-8"
//           style={
//             isScanned
//               ? { transform: `rotate(${extraction.ocr_skew_degrees * 0.4}deg)` }
//               : undefined
//           }
//         >
//           {/* Header */}
//           <div>
//             <div className="flex justify-between items-start gap-4 border-b border-slate-300 pb-5 pt-2">
//               <div className="flex-1 min-w-0">
//                 <HighlightWrap label="Vendor" active={showBoxes}>
//                   <div className="font-bold text-sm text-slate-900 leading-snug">
//                     {extraction.vendor_name?.value}
//                   </div>
//                 </HighlightWrap>
//                 <div className="text-[10px] text-slate-500 mt-1.5">
//                   TAX INVOICE / BILLING STATEMENT
//                 </div>
//               </div>

//               <div className="text-right space-y-2.5 shrink-0">
//                 <HighlightWrap label="Inv #" active={showBoxes}>
//                   <div>
//                     <span className="text-slate-400">INV #: </span>
//                     <span className="font-bold">
//                       {extraction.invoice_number?.value || "MISSING"}
//                     </span>
//                   </div>
//                 </HighlightWrap>

//                 <HighlightWrap label="Date" active={showBoxes}>
//                   <div>
//                     <span className="text-slate-400">DATE: </span>
//                     <span>{extraction.invoice_date?.value}</span>
//                   </div>
//                 </HighlightWrap>

//                 <HighlightWrap
//                   label="PO #"
//                   active={showBoxes && Boolean(extraction.po_number?.value)}
//                 >
//                   <div>
//                     <span className="text-slate-400">PO REF: </span>
//                     <span
//                       className={
//                         extraction.po_number?.value
//                           ? "font-bold text-indigo-700"
//                           : "text-amber-600 italic"
//                       }
//                     >
//                       {extraction.po_number?.value || "NOT SPECIFIED"}
//                     </span>
//                   </div>
//                 </HighlightWrap>
//               </div>
//             </div>

//             {/* Line Items Table */}
//             <div className="mt-6">
//               <div className="grid grid-cols-12 text-[10px] font-bold text-slate-500 border-b border-slate-200 pb-1.5">
//                 <div className="col-span-6">DESCRIPTION</div>
//                 <div className="col-span-2 text-right">QTY</div>
//                 <div className="col-span-2 text-right">RATE</div>
//                 <div className="col-span-2 text-right">AMOUNT</div>
//               </div>
//               <div className="space-y-3 mt-3">
//                 {extraction.line_items?.map((item, idx) => (
//                   <HighlightWrap
//                     key={idx}
//                     label={`Line ${idx + 1}`}
//                     active={showBoxes}
//                   >
//                     <div className="grid grid-cols-12 py-1 text-[11px] items-center">
//                       <div className="col-span-6 pr-2 font-sans font-medium text-slate-800">
//                         {item.description}
//                       </div>
//                       <div className="col-span-2 text-right">
//                         {item.quantity}{" "}
//                         <span className="text-[9px] text-slate-400">
//                           {item.uom}
//                         </span>
//                       </div>
//                       <div className="col-span-2 text-right">
//                         ${item.unit_price.toFixed(2)}
//                       </div>
//                       <div className="col-span-2 text-right font-semibold">
//                         ${item.line_total.toFixed(2)}
//                       </div>
//                     </div>
//                   </HighlightWrap>
//                 ))}
//               </div>
//             </div>
//           </div>

//           {/* Totals Footer */}
//           <div className="border-t border-slate-300 pt-4 flex justify-end">
//             <div className="w-52 space-y-2 text-[11px]">
//               <div className="flex justify-between text-slate-500">
//                 <span>Subtotal:</span>
//                 <span>
//                   ${Number(extraction.subtotal?.value || 0).toFixed(2)}
//                 </span>
//               </div>
//               <div className="flex justify-between text-slate-500">
//                 <span>Tax {extraction.tax_embedded ? "(Extracted)" : ""}:</span>
//                 <span>
//                   ${Number(extraction.tax_amount?.value || 0).toFixed(2)}
//                 </span>
//               </div>
//               <HighlightWrap label="Total" active={showBoxes} className="pt-1">
//                 <div className="flex justify-between font-bold text-sm text-slate-900 border-t border-slate-300 pt-1.5">
//                   <span>TOTAL ({extraction.currency?.value}):</span>
//                   <span>
//                     ${Number(extraction.grand_total?.value || 0).toFixed(2)}
//                   </span>
//                 </div>
//               </HighlightWrap>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

import { ScanLine, FileText } from "lucide-react";

function HighlightWrap({
  fieldKey,
  label,
  active,
  hoveredField,
  onHover,
  children,
  className = "",
}) {
  const isFocused = hoveredField === fieldKey;

  return (
    <div
      onMouseEnter={() => onHover?.(fieldKey)}
      onMouseLeave={() => onHover?.(null)}
      className={`relative transition-all duration-150 rounded-xs ${
        isFocused
          ? "ring-2 ring-amber-500 bg-amber-400/20 px-1.5 -mx-1.5 py-0.5 -my-0.5 scale-[1.01]"
          : active
            ? "ring-2 ring-indigo-500/75 bg-indigo-500/10 px-1.5 -mx-1.5 py-0.5 -my-0.5"
            : ""
      } ${className}`}
    >
      {(active || isFocused) && (
        <span
          className={`absolute -top-4 left-0 text-white text-[9px] font-sans font-semibold px-1.5 rounded-xs shadow-2xs z-10 whitespace-nowrap ${
            isFocused ? "bg-amber-600" : "bg-indigo-600"
          }`}
        >
          {label}
        </span>
      )}
      {children}
    </div>
  );
}

export default function InvoiceDocument({
  extraction,
  activeStage,
  uploadedFileUrl,
  hoveredField,
  setHoveredField,
}) {
  if (!extraction) return null;

  if (uploadedFileUrl) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col h-full min-h-[560px] shadow-2xs">
        <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-indigo-600" />
            Uploaded PDF Document
          </span>
          <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 font-mono text-[11px]">
            {extraction.source_type}
          </span>
        </div>
        <iframe
          src={uploadedFileUrl}
          title="Uploaded Invoice PDF"
          className="w-full flex-1 min-h-[520px]"
        />
      </div>
    );
  }

  const isScanned = extraction.source_type === "SCANNED_OCR";
  const showBoxes = activeStage === 1;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-2xs">
      <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700 flex items-center gap-1.5">
          {isScanned ? (
            <ScanLine className="w-4 h-4 text-amber-600" />
          ) : (
            <FileText className="w-4 h-4 text-indigo-600" />
          )}
          {isScanned
            ? `Scanned Image (${extraction.ocr_skew_degrees}° skew)`
            : "Native Machine-Readable PDF"}
        </span>
        {showBoxes && (
          <span className="text-indigo-600 font-medium text-[11px]">
            Hover fields to cross-highlight
          </span>
        )}
      </div>

      <div className="p-6 bg-slate-200/60 flex-1 flex items-center justify-center">
        <div
          className="w-full max-w-lg bg-white shadow-lg border border-slate-300/90 p-7 font-mono text-xs text-slate-800 flex flex-col justify-between gap-8 rounded-xs"
          style={
            isScanned
              ? { transform: `rotate(${extraction.ocr_skew_degrees * 0.4}deg)` }
              : undefined
          }
        >
          <div>
            <div className="flex justify-between items-start gap-4 border-b border-slate-300 pb-5 pt-2">
              <div className="flex-1 min-w-0">
                <HighlightWrap
                  fieldKey="vendor_name"
                  label="Vendor"
                  active={showBoxes}
                  hoveredField={hoveredField}
                  onHover={setHoveredField}
                >
                  <div className="font-bold text-sm text-slate-900 leading-snug">
                    {extraction.vendor_name?.value}
                  </div>
                </HighlightWrap>
                <div className="text-[10px] text-slate-400 mt-1.5">
                  TAX INVOICE / BILLING STATEMENT
                </div>
              </div>

              <div className="text-right space-y-2.5 shrink-0">
                <HighlightWrap
                  fieldKey="invoice_number"
                  label="Inv #"
                  active={showBoxes}
                  hoveredField={hoveredField}
                  onHover={setHoveredField}
                >
                  <div>
                    <span className="text-slate-400">INV #: </span>
                    <span className="font-bold">
                      {extraction.invoice_number?.value || "MISSING"}
                    </span>
                  </div>
                </HighlightWrap>

                <HighlightWrap
                  fieldKey="invoice_date"
                  label="Date"
                  active={showBoxes}
                  hoveredField={hoveredField}
                  onHover={setHoveredField}
                >
                  <div>
                    <span className="text-slate-400">DATE: </span>
                    <span>{extraction.invoice_date?.value}</span>
                  </div>
                </HighlightWrap>

                <HighlightWrap
                  fieldKey="po_number"
                  label="PO #"
                  active={showBoxes && Boolean(extraction.po_number?.value)}
                  hoveredField={hoveredField}
                  onHover={setHoveredField}
                >
                  <div>
                    <span className="text-slate-400">PO REF: </span>
                    <span
                      className={
                        extraction.po_number?.value
                          ? "font-bold text-indigo-700"
                          : "text-amber-600 italic"
                      }
                    >
                      {extraction.po_number?.value || "NOT SPECIFIED"}
                    </span>
                  </div>
                </HighlightWrap>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="mt-6">
              <div className="grid grid-cols-12 text-[10px] font-bold text-slate-400 border-b border-slate-200 pb-1.5">
                <div className="col-span-6">DESCRIPTION</div>
                <div className="col-span-2 text-right">QTY</div>
                <div className="col-span-2 text-right">RATE</div>
                <div className="col-span-2 text-right">AMOUNT</div>
              </div>
              <div className="space-y-3 mt-3">
                {extraction.line_items?.map((item, idx) => (
                  <HighlightWrap
                    key={idx}
                    fieldKey={`line_${idx}`}
                    label={`Line ${idx + 1}`}
                    active={showBoxes}
                    hoveredField={hoveredField}
                    onHover={setHoveredField}
                  >
                    <div className="grid grid-cols-12 py-1 text-[11px] items-center">
                      <div className="col-span-6 pr-2 font-sans font-medium text-slate-800">
                        {item.description}
                      </div>
                      <div className="col-span-2 text-right">
                        {item.quantity}{" "}
                        <span className="text-[9px] text-slate-400">
                          {item.uom}
                        </span>
                      </div>
                      <div className="col-span-2 text-right">
                        ${item.unit_price.toFixed(2)}
                      </div>
                      <div className="col-span-2 text-right font-semibold">
                        ${item.line_total.toFixed(2)}
                      </div>
                    </div>
                  </HighlightWrap>
                ))}
              </div>
            </div>
          </div>

          {/* Totals Footer */}
          <div className="border-t border-slate-300 pt-4 flex justify-end">
            <div className="w-56 space-y-2 text-[11px]">
              <HighlightWrap
                fieldKey="subtotal"
                label="Subtotal"
                active={false}
                hoveredField={hoveredField}
                onHover={setHoveredField}
              >
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal:</span>
                  <span>
                    ${Number(extraction.subtotal?.value || 0).toFixed(2)}
                  </span>
                </div>
              </HighlightWrap>

              <HighlightWrap
                fieldKey="tax_amount"
                label="Tax"
                active={false}
                hoveredField={hoveredField}
                onHover={setHoveredField}
              >
                <div className="flex justify-between text-slate-500">
                  <span>
                    Tax {extraction.tax_embedded ? "(Extracted)" : ""}:
                  </span>
                  <span>
                    ${Number(extraction.tax_amount?.value || 0).toFixed(2)}
                  </span>
                </div>
              </HighlightWrap>

              <HighlightWrap
                fieldKey="grand_total"
                label="Total"
                active={showBoxes}
                hoveredField={hoveredField}
                onHover={setHoveredField}
                className="pt-1"
              >
                <div className="flex justify-between font-bold text-sm text-slate-900 border-t border-slate-300 pt-1.5">
                  <span>TOTAL ({extraction.currency?.value}):</span>
                  <span>
                    ${Number(extraction.grand_total?.value || 0).toFixed(2)}
                  </span>
                </div>
              </HighlightWrap>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
