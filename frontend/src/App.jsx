// import { useEffect, useState } from "react";
// import {
//   fetchScenarios,
//   fetchWalkthrough,
//   uploadAndAnalyzePdf,
// } from "./api/invoiceApi";
// import HeaderBar from "./components/HeaderBar";
// import ScenarioSidebar from "./components/ScenarioSidebar";
// import InvoiceDocument from "./components/InvoiceDocument";
// import PipelineStepper from "./components/PipelineStepper";
// import StageInspector from "./components/StageInspector";
// import ErpDatabaseView from "./components/ErpDatabaseView";

// export default function App() {
//   const [activeTab, setActiveTab] = useState("workbench"); // 'workbench' | 'database'
//   const [scenarios, setScenarios] = useState([]);
//   const [selectedScenarioId, setSelectedScenarioId] = useState("happy-path");
//   const [walkthrough, setWalkthrough] = useState(null);
//   const [activeStage, setActiveStage] = useState(4); // Default to Stage 4 or step 1->4
//   const [uploadedPdfUrl, setUploadedPdfUrl] = useState(null);
//   const [isUploading, setIsUploading] = useState(false);
//   const [errorMsg, setErrorMsg] = useState("");

//   useEffect(() => {
//     fetchScenarios()
//       .then((list) => {
//         setScenarios(list);
//         if (list.length > 0) loadScenario(list[0].id);
//       })
//       .catch((err) => setErrorMsg(err.message));
//   }, []);

//   const loadScenario = async (id) => {
//     setErrorMsg("");
//     setUploadedPdfUrl(null);
//     setSelectedScenarioId(id);
//     setActiveTab("workbench");
//     try {
//       const data = await fetchWalkthrough(id);
//       setWalkthrough(data);
//       setActiveStage(1); // Start user at Stage 1 so they can click through 1 -> 2 -> 3 -> 4
//     } catch (err) {
//       setErrorMsg(err.message);
//     }
//   };

//   const handleUploadPdf = async (file) => {
//     setErrorMsg("");
//     setIsUploading(true);
//     setSelectedScenarioId("");
//     setActiveTab("workbench");
//     try {
//       const data = await uploadAndAnalyzePdf(file);
//       setUploadedPdfUrl(URL.createObjectURL(file));
//       setWalkthrough(data);
//       setActiveStage(1);
//     } catch (err) {
//       setErrorMsg(err.message);
//     } finally {
//       setIsUploading(false);
//     }
//   };

//   return (
//     <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
//       <HeaderBar
//         activeTab={activeTab}
//         setActiveTab={setActiveTab}
//         onUploadPdf={handleUploadPdf}
//         isUploading={isUploading}
//       />

//       {errorMsg && (
//         <div className="bg-rose-600 text-white text-xs px-6 py-2 font-medium">
//           Error: {errorMsg}
//         </div>
//       )}

//       {activeTab === "database" ? (
//         <main className="flex-1">
//           <ErpDatabaseView />
//         </main>
//       ) : (
//         <div className="flex-1 flex flex-col lg:flex-row">
//           <ScenarioSidebar
//             scenarios={scenarios}
//             selectedId={selectedScenarioId}
//             onSelect={loadScenario}
//           />

//           <main className="flex-1 p-6 space-y-5 overflow-y-auto">
//             {walkthrough && (
//               <>
//                 {/* Scenario Title & Step Navigation */}
//                 <div className="flex flex-wrap items-center justify-between gap-3">
//                   <div>
//                     <h2 className="text-lg font-bold text-slate-900">
//                       {walkthrough.title}
//                     </h2>
//                     <p className="text-xs text-slate-500">
//                       {walkthrough.subtitle}
//                     </p>
//                   </div>
//                   <div className="flex items-center gap-2">
//                     <button
//                       onClick={() => setActiveStage((s) => Math.max(1, s - 1))}
//                       disabled={activeStage === 1}
//                       className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg disabled:opacity-40 cursor-pointer"
//                     >
//                       ← Previous Stage
//                     </button>
//                     <button
//                       onClick={() => setActiveStage((s) => Math.min(4, s + 1))}
//                       disabled={activeStage === 4}
//                       className="px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-lg disabled:opacity-40 cursor-pointer"
//                     >
//                       Next Stage →
//                     </button>
//                   </div>
//                 </div>

//                 {/* 4-Stage Pipeline Stepper */}
//                 <PipelineStepper
//                   data={walkthrough}
//                   activeStage={activeStage}
//                   setActiveStage={setActiveStage}
//                 />

//                 {/* Split Pane: Left Document Preview | Right Stage X-Ray Inspector */}
//                 <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
//                   <div className="xl:col-span-5">
//                     <InvoiceDocument
//                       extraction={walkthrough.stage_1_extraction}
//                       activeStage={activeStage}
//                       uploadedFileUrl={uploadedPdfUrl}
//                     />
//                   </div>
//                   <div className="xl:col-span-7">
//                     <StageInspector
//                       data={walkthrough}
//                       activeStage={activeStage}
//                     />
//                   </div>
//                 </div>
//               </>
//             )}
//           </main>
//         </div>
//       )}
//     </div>
//   );
// }

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import {
  fetchScenarios,
  fetchWalkthrough,
  uploadAndAnalyzePdf,
} from "./api/invoiceApi";
import HeaderBar from "./components/HeaderBar";
import InvoiceDocument from "./components/InvoiceDocument";
import PipelineStepper from "./components/PipelineStepper";
import StageInspector from "./components/StageInspector";
import ErpDatabaseView from "./components/ErpDatabaseView";

export default function App() {
  const [activeTab, setActiveTab] = useState("workbench");
  const [scenarios, setScenarios] = useState([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState("happy-path");
  const [walkthrough, setWalkthrough] = useState(null);
  const [activeStage, setActiveStage] = useState(1);
  const [hoveredField, setHoveredField] = useState(null);
  const [uploadedPdfUrl, setUploadedPdfUrl] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    fetchScenarios()
      .then((list) => {
        setScenarios(list);
        if (list.length > 0) loadScenario(list[0].id);
      })
      .catch((err) => setErrorMsg(err.message));
  }, []);

  const loadScenario = async (id) => {
    setErrorMsg("");
    setUploadedPdfUrl(null);
    setSelectedScenarioId(id);
    setActiveTab("workbench");
    try {
      const data = await fetchWalkthrough(id);
      setWalkthrough(data);
      setActiveStage(1);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleUploadPdf = async (file) => {
    setErrorMsg("");
    setIsUploading(true);
    setSelectedScenarioId("");
    setActiveTab("workbench");
    try {
      const data = await uploadAndAnalyzePdf(file);
      setUploadedPdfUrl(URL.createObjectURL(file));
      setWalkthrough(data);
      setActiveStage(1);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      <HeaderBar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        scenarios={scenarios}
        selectedScenarioId={selectedScenarioId}
        onSelectScenario={loadScenario}
        activeTitle={walkthrough?.title}
        onUploadPdf={handleUploadPdf}
        isUploading={isUploading}
      />

      {errorMsg && (
        <div className="bg-rose-600 text-white text-xs px-6 py-2 font-medium">
          Error: {errorMsg}
        </div>
      )}

      {activeTab === "database" ? (
        <main className="flex-1">
          <ErpDatabaseView />
        </main>
      ) : (
        <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-5">
          {walkthrough && (
            <>
              {/* Title + Policy Pill Strip + Stage Controls */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {walkthrough.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {walkthrough.subtitle}
                  </p>
                </div>

                {/* Compact Policy Strip */}
                <div className="hidden lg:flex items-center gap-3 bg-slate-50 border border-slate-200/80 px-3.5 py-1.5 rounded-xl text-[11px] text-slate-600">
                  <span className="font-semibold text-slate-800 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Policy:
                  </span>
                  <span>
                    Tolerance{" "}
                    <strong className="font-mono text-slate-800">
                      ±2% / $50
                    </strong>
                  </span>
                  <span className="text-slate-300">|</span>
                  <span>
                    Dupe Window{" "}
                    <strong className="font-mono text-slate-800">30d</strong>
                  </span>
                  <span className="text-slate-300">|</span>
                  <span>
                    Min OCR{" "}
                    <strong className="font-mono text-slate-800">80%</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveStage((s) => Math.max(1, s - 1))}
                    disabled={activeStage === 1}
                    className="px-3 py-1.5 text-xs font-medium bg-white hover:bg-slate-50 border border-slate-300 rounded-xl disabled:opacity-40 cursor-pointer"
                  >
                    ← Prev
                  </button>
                  <button
                    onClick={() => setActiveStage((s) => Math.min(4, s + 1))}
                    disabled={activeStage === 4}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl disabled:opacity-40 cursor-pointer"
                  >
                    Next Stage →
                  </button>
                </div>
              </div>

              {/* 4-Stage Pipeline Stepper */}
              <PipelineStepper
                data={walkthrough}
                activeStage={activeStage}
                setActiveStage={setActiveStage}
              />

              {/* Split Pane: Left Document Preview | Right Stage X-Ray Inspector */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-5">
                  <InvoiceDocument
                    extraction={walkthrough.stage_1_extraction}
                    activeStage={activeStage}
                    uploadedFileUrl={uploadedPdfUrl}
                    hoveredField={hoveredField}
                    setHoveredField={setHoveredField}
                  />
                </div>
                <div className="lg:col-span-7">
                  <StageInspector
                    data={walkthrough}
                    activeStage={activeStage}
                    hoveredField={hoveredField}
                    setHoveredField={setHoveredField}
                  />
                </div>
              </div>
            </>
          )}
        </main>
      )}
    </div>
  );
}
