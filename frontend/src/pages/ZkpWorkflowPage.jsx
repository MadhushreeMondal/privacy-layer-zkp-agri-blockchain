import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api/client";
import {
  CROPS,
  MODULES,
  getInputSchema,
  mapPublicInputs,
  parseNumericInputs,
} from "../utils/moduleHelpers";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { Toast } from "../components/Toast";

const PIPELINE_STEPS = ["Input", "Witness", "Prove", "Verify", "Result"];

export function ZkpWorkflowPage() {
  const [selectedCrop, setSelectedCrop] = useState("potato");
  const [selectedModule, setSelectedModule] = useState("price");
  const [privateInputs, setPrivateInputs] = useState({});
  const [publicInputs, setPublicInputs] = useState({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "info" });
  const [pipelineResult, setPipelineResult] = useState(null);
  const [proofPayload, setProofPayload] = useState(null);
  const [activeStep, setActiveStep] = useState(0);

  const schema = useMemo(() => getInputSchema(selectedModule), [selectedModule]);

  useEffect(() => {
    async function loadCrop() {
      try {
        const payload = await apiRequest(`/crop/${selectedCrop}`);
        const mapped = mapPublicInputs(selectedModule, payload.data);
        setPublicInputs(mapped);
        setPrivateInputs(Object.fromEntries(schema.private.map((f) => [f, ""])));
        setPipelineResult(null);
        setProofPayload(null);
        setActiveStep(0);
      } catch (err) {
        setToast({ message: err.message, type: "error" });
      }
    }
    loadCrop();
  }, [selectedCrop, selectedModule, schema.private]);

  const updateField = (setter, field, value) => setter((prev) => ({ ...prev, [field]: value }));

  async function runPipeline() {
    setLoading(true);
    setToast({ message: "", type: "info" });
    setActiveStep(1);
    try {
      const body = {
        module: selectedModule,
        privateInputs: parseNumericInputs(privateInputs),
        publicInputs,
      };
      setActiveStep(2);
      const result = await apiRequest("/zkp/pipeline", {
        method: "POST",
        body: JSON.stringify(body),
      });
      setActiveStep(4);
      setPipelineResult(result);
      setProofPayload({ proof: result.proof, publicSignals: result.publicSignals });
      setToast({
        message: result.valid ? "Pipeline completed — proof valid" : "Pipeline completed — invalid proof",
        type: result.valid ? "success" : "error",
      });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
      setActiveStep(0);
    } finally {
      setLoading(false);
    }
  }

  async function generateOnly() {
    setLoading(true);
    try {
      const result = await apiRequest("/generate-proof", {
        method: "POST",
        body: JSON.stringify({
          module: selectedModule,
          privateInputs: parseNumericInputs(privateInputs),
          publicInputs,
        }),
      });
      setProofPayload({ proof: result.proof, publicSignals: result.publicSignals });
      setPipelineResult({ ...result, logs: [{ step: "prove", message: "Proof generated (stepwise mode)" }] });
      setActiveStep(3);
      setToast({ message: "Proof generated successfully", type: "success" });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    } finally {
      setLoading(false);
    }
  }

  async function verifyOnly() {
    if (!proofPayload) return;
    setLoading(true);
    try {
      const result = await apiRequest("/verify-proof", {
        method: "POST",
        body: JSON.stringify({ module: selectedModule, ...proofPayload }),
      });
      setPipelineResult((prev) => ({
        ...prev,
        valid: result.valid,
        verificationTimeMs: result.verificationTimeMs,
      }));
      setActiveStep(4);
      setToast({
        message: result.valid ? "Verification: Valid" : "Verification: Invalid",
        type: result.valid ? "success" : "error",
      });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>Zero-Knowledge Proof Workflow</h1>
        <p className="muted">Input → Witness → Proof → Verification → Result</p>
      </header>

      <div className="pipeline-steps">
        {PIPELINE_STEPS.map((label, index) => (
          <div
            key={label}
            className={`pipeline-step ${index <= activeStep ? "active" : ""} ${index < activeStep ? "done" : ""}`}
          >
            <span className="step-num">{index + 1}</span>
            {label}
          </div>
        ))}
      </div>

      <div className="toolbar">
        <label>
          Crop
          <select value={selectedCrop} onChange={(e) => setSelectedCrop(e.target.value)}>
            {CROPS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="modules">
        {MODULES.map((mod) => (
          <button
            key={mod.key}
            type="button"
            className={`module-card ${selectedModule === mod.key ? "active" : ""}`}
            onClick={() => setSelectedModule(mod.key)}
          >
            {mod.title}
          </button>
        ))}
      </div>

      <div className="card">
        <div className="input-groups">
          <div>
            <h3>Private inputs (witness)</h3>
            {schema.private.map((field) => (
              <label key={field}>
                {field}
                <input
                  type="number"
                  value={privateInputs[field] ?? ""}
                  onChange={(e) => updateField(setPrivateInputs, field, e.target.value)}
                />
              </label>
            ))}
          </div>
          <div>
            <h3>Public inputs</h3>
            {schema.public.map((field) => (
              <label key={field}>
                {field}
                <input
                  type="number"
                  value={publicInputs[field] ?? ""}
                  onChange={(e) => updateField(setPublicInputs, field, Number(e.target.value))}
                />
              </label>
            ))}
          </div>
        </div>

        <div className="actions">
          <button type="button" className="btn-primary" disabled={loading} onClick={runPipeline}>
            Run full pipeline
          </button>
          <button type="button" className="btn-secondary" disabled={loading} onClick={generateOnly}>
            Generate proof only
          </button>
          <button type="button" className="btn-secondary" disabled={loading || !proofPayload} onClick={verifyOnly}>
            Verify proof only
          </button>
        </div>
        {loading ? <LoadingSpinner label="Processing ZKP…" /> : null}
        <Toast message={toast.message} type={toast.type} />
      </div>

      {pipelineResult ? (
        <div className="card result-panel">
          <h2>Results</h2>
          <div className={`status-badge ${pipelineResult.valid ? "valid" : "invalid"}`}>
            {pipelineResult.valid === undefined
              ? "Proof ready"
              : pipelineResult.valid
                ? "VALID"
                : "INVALID"}
          </div>
          <div className="metrics-grid">
            <div><span>Witness time</span><strong>{pipelineResult.witnessTimeMs ?? "—"} ms</strong></div>
            <div><span>Generation time</span><strong>{pipelineResult.generationTimeMs ?? "—"} ms</strong></div>
            <div><span>Verification time</span><strong>{pipelineResult.verificationTimeMs ?? "—"} ms</strong></div>
            <div><span>Proof size</span><strong>{pipelineResult.proofSizeBytes ?? "—"} B</strong></div>
            <div><span>Witness size</span><strong>{pipelineResult.witnessSizeBytes ?? "—"} B</strong></div>
          </div>
          {pipelineResult.logs?.length ? (
            <div className="log-panel">
              <h3>Pipeline logs</h3>
              <ul>
                {pipelineResult.logs.map((entry, i) => (
                  <li key={`${entry.step}-${i}`}>
                    <code>{entry.step}</code> — {entry.message}
                    <small>{entry.timestamp}</small>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
