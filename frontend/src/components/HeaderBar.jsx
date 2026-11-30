// import { Database, FileCheck2, Upload, Loader2 } from "lucide-react";
// import { useRef } from "react";

// export default function HeaderBar({
//   activeTab,
//   setActiveTab,
//   onUploadPdf,
//   isUploading,
// }) {
//   const fileInputRef = useRef(null);

//   const handleFileChange = (e) => {
//     const file = e.target.files?.[0];
//     if (file) {
//       onUploadPdf(file);
//       e.target.value = "";
//     }
//   };

//   return (
//     <header className="bg-slate-900 text-white border-b border-slate-800 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
//       <div className="flex items-center gap-3">
//         <div className="bg-indigo-600 p-2 rounded-lg">
//           <FileCheck2 className="w-5 h-5 text-white" />
//         </div>
//         <div>
//           <h1 className="font-semibold text-base tracking-tight">
//             GlassBox AP
//           </h1>
//           <p className="text-xs text-slate-400">
//             PDF-to-Decision Invoice Intelligence Walkthrough
//           </p>
//         </div>
//       </div>

//       {/* Navigation Tabs */}
//       <nav className="flex items-center bg-slate-800 p-1 rounded-lg text-sm">
//         <button
//           onClick={() => setActiveTab("workbench")}
//           className={`px-3.5 py-1.5 rounded-md font-medium transition ${
//             activeTab === "workbench"
//               ? "bg-indigo-600 text-white shadow-sm"
//               : "text-slate-300 hover:text-white"
//           }`}
//         >
//           Pipeline Workbench
//         </button>
//         <button
//           onClick={() => setActiveTab("database")}
//           className={`px-3.5 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition ${
//             activeTab === "database"
//               ? "bg-indigo-600 text-white shadow-sm"
//               : "text-slate-300 hover:text-white"
//           }`}
//         >
//           <Database className="w-4 h-4" />
//           SQLAlchemy ERP Tables
//         </button>
//       </nav>

//       {/* Live PDF Upload CTA */}
//       <div>
//         <input
//           ref={fileInputRef}
//           type="file"
//           accept=".pdf"
//           onChange={handleFileChange}
//           className="hidden"
//         />
//         <button
//           onClick={() => fileInputRef.current?.click()}
//           disabled={isUploading}
//           className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center gap-2 transition cursor-pointer"
//         >
//           {isUploading ? (
//             <>
//               <Loader2 className="w-4 h-4 animate-spin" />
//               Running Groq + SQLAlchemy...
//             </>
//           ) : (
//             <>
//               <Upload className="w-4 h-4" />
//               Upload Live PDF
//             </>
//           )}
//         </button>
//       </div>
//     </header>
//   );
// }

import { Database, FileCheck2, Upload, Loader2 } from "lucide-react";
import { useRef } from "react";
import ScenarioDropdown from "./ScenarioDropdown";

export default function HeaderBar({
  activeTab,
  setActiveTab,
  scenarios,
  selectedScenarioId,
  onSelectScenario,
  activeTitle,
  onUploadPdf,
  isUploading,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadPdf(file);
      e.target.value = "";
    }
  };

  return (
    <header className="bg-slate-950 text-white border-b border-slate-800 px-6 py-3 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-40">
      {/* Brand + Scenario Dropdown */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="bg-indigo-600 p-2 rounded-xl shadow-xs">
            <FileCheck2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-tight leading-none">
              GlassBox AP
            </h1>
            <p className="text-[11px] text-slate-400 mt-1">
              PDF-to-Decision Engine
            </p>
          </div>
        </div>

        <div className="h-6 w-px bg-slate-800 hidden md:block" />

        <ScenarioDropdown
          scenarios={scenarios}
          selectedId={selectedScenarioId}
          onSelect={onSelectScenario}
          activeTitle={activeTitle}
        />
      </div>

      {/* Right Controls: View Switcher + Live PDF Upload */}
      <div className="flex items-center gap-3">
        <nav className="flex items-center bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs">
          <button
            onClick={() => setActiveTab("workbench")}
            className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
              activeTab === "workbench"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Pipeline Workbench
          </button>
          <button
            onClick={() => setActiveTab("database")}
            className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === "database"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            ERP Database
          </button>
        </nav>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold px-3.5 py-2 rounded-xl flex items-center gap-2 transition shadow-xs cursor-pointer"
        >
          {isUploading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Analyzing PDF...
            </>
          ) : (
            <>
              <Upload className="w-3.5 h-3.5" />
              Upload Live PDF
            </>
          )}
        </button>
      </div>
    </header>
  );
}
