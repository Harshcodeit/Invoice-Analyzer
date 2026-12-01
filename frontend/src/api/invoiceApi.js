const API_BASE = import.meta.env.VITE_API_URL || "";

export async function fetchScenarios() {
  const res = await fetch(`${API_BASE}/api/scenarios`);
  if (!res.ok) throw new Error("Failed to load scenarios");
  return res.json();
}

export async function fetchWalkthrough(scenarioId) {
  const res = await fetch(`${API_BASE}/api/walkthrough/${scenarioId}`);
  if (!res.ok) throw new Error(`Failed to load scenario: ${scenarioId}`);
  return res.json();
}

export async function uploadAndAnalyzePdf(file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE}/api/analyze-pdf`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "PDF processing failed");
  }
  return res.json();
}

export async function fetchErpState() {
  const res = await fetch(`${API_BASE}/api/erp-state`);
  if (!res.ok) throw new Error("Failed to load SQLAlchemy ERP database");
  return res.json();
}

export async function fetchPastRuns() {
  const res = await fetch(`${API_BASE}/api/runs`);
  if (!res.ok) throw new Error("Failed to load past runs");
  return res.json();
}

export async function fetchRunById(runId) {
  const res = await fetch(`${API_BASE}/api/runs/${runId}`);
  if (!res.ok) throw new Error(`Failed to load run #${runId}`);
  return res.json();
}
