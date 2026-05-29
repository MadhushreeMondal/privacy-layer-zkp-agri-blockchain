import { useState } from "react";
import { apiRequest } from "../api/client";
import { Toast } from "../components/Toast";
import { LoadingSpinner } from "../components/LoadingSpinner";

export function SecurityPage() {
  const [module, setModule] = useState("price");
  const [proofJson, setProofJson] = useState("");
  const [signalsJson, setSignalsJson] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "info" });

  async function runTests() {
    setLoading(true);
    setToast({ message: "", type: "info" });
    try {
      const proof = JSON.parse(proofJson);
      const publicSignals = JSON.parse(signalsJson);
      const data = await apiRequest("/security/test", {
        method: "POST",
        body: JSON.stringify({ module, proof, publicSignals, scenario: "all" }),
      });
      setResults(data);
      setToast({
        message: data.allPassed ? "All security checks passed" : "Some checks failed unexpectedly",
        type: data.allPassed ? "success" : "error",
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
        <h1>Security Testing Lab</h1>
        <p className="muted">Simulate tampering, invalid proofs, and hash mismatch detection</p>
      </header>
      <Toast message={toast.message} type={toast.type} />

      <section className="card">
        <label>Module <select value={module} onChange={(e) => setModule(e.target.value)}><option>price</option><option>organic</option><option>yield</option><option>inventory</option><option>storage</option></select></label>
        <label>Valid proof JSON<textarea rows={5} value={proofJson} onChange={(e) => setProofJson(e.target.value)} placeholder="Paste a valid proof from ZKP workflow" /></label>
        <label>Public signals JSON<textarea rows={3} value={signalsJson} onChange={(e) => setSignalsJson(e.target.value)} /></label>
        <button type="button" className="btn-primary" onClick={runTests}>Run security scenarios</button>
        {loading ? <LoadingSpinner label="Running tests…" /> : null}
      </section>

      {results ? (
        <section className="card">
          <h2>Validation results</h2>
          <p className={`status-badge ${results.allPassed ? "valid" : "invalid"}`}>
            {results.allPassed ? "ALL CHECKS PASSED" : "REVIEW FAILURES"}
          </p>
          <table>
            <thead>
              <tr><th>Test</th><th>Expected</th><th>Actual</th><th>Passed</th></tr>
            </thead>
            <tbody>
              {results.results.map((row) => (
                <tr key={row.test}>
                  <td>{row.test}</td>
                  <td>{String(row.expectValid)}</td>
                  <td>{row.actualValid !== undefined ? String(row.actualValid) : "—"}</td>
                  <td><span className={`pill ${row.passed ? "verified" : "rejected"}`}>{row.passed ? "yes" : "no"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}
