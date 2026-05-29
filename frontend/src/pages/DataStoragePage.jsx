import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { Toast } from "../components/Toast";
import { LoadingSpinner } from "../components/LoadingSpinner";

export function DataStoragePage() {
  const { hasPermission } = useAuth();
  const [records, setRecords] = useState([]);
  const [crop, setCrop] = useState("potato");
  const [module, setModule] = useState("price");
  const [payload, setPayload] = useState('{"selling_price": 20}');
  const [verifyId, setVerifyId] = useState("");
  const [verifyPayload, setVerifyPayload] = useState("{}");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "info" });

  async function loadRecords() {
    try {
      const data = await apiRequest("/data/records");
      setRecords(data.records || []);
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    }
  }

  useEffect(() => {
    loadRecords();
  }, []);

  async function register() {
    setLoading(true);
    try {
      const parsed = JSON.parse(payload);
      const res = await apiRequest("/data/register", {
        method: "POST",
        body: JSON.stringify({ crop, module, payload: parsed }),
      });
      setResult(res);
      setToast({ message: "Hash stored on-chain (simulated)", type: "success" });
      await loadRecords();
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    } finally {
      setLoading(false);
    }
  }

  async function verify() {
    setLoading(true);
    try {
      const parsed = JSON.parse(verifyPayload);
      const res = await apiRequest("/data/verify", {
        method: "POST",
        body: JSON.stringify({ recordId: verifyId, payload: parsed }),
      });
      setResult(res);
      setToast({
        message: res.message,
        type: res.valid ? "success" : "error",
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
        <h1>Blockchain Data Storage</h1>
        <p className="muted">Off-chain agricultural data with on-chain SHA-256 hashes only</p>
      </header>
      <Toast message={toast.message} type={toast.type} />
      {loading ? <LoadingSpinner /> : null}

      {hasPermission("data-register") ? (
        <section className="card">
          <h2>Register data hash</h2>
          <div className="toolbar">
            <label>Crop <select value={crop} onChange={(e) => setCrop(e.target.value)}><option>potato</option><option>wheat</option><option>rice</option></select></label>
            <label>Module <select value={module} onChange={(e) => setModule(e.target.value)}><option>price</option><option>organic</option><option>yield</option><option>inventory</option><option>storage</option></select></label>
          </div>
          <label>Payload (off-chain)<textarea rows={4} value={payload} onChange={(e) => setPayload(e.target.value)} /></label>
          <button type="button" className="btn-primary" onClick={register}>Register hash</button>
        </section>
      ) : null}

      {hasPermission("data-verify") ? (
        <section className="card">
          <h2>Verify integrity</h2>
          <label>Record ID <input value={verifyId} onChange={(e) => setVerifyId(e.target.value)} /></label>
          <label>Payload to check<textarea rows={3} value={verifyPayload} onChange={(e) => setVerifyPayload(e.target.value)} /></label>
          <button type="button" className="btn-secondary" onClick={verify}>Verify hash</button>
        </section>
      ) : null}

      {result ? (
        <section className="card">
          <h2>Last operation</h2>
          <pre className="code-block">{JSON.stringify(result, null, 2)}</pre>
        </section>
      ) : null}

      <section className="card">
        <h2>Records</h2>
        <table>
          <thead>
            <tr><th>ID</th><th>Crop</th><th>Module</th><th>Hash</th></tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td className="mono">{r.id}</td>
                <td>{r.crop}</td>
                <td>{r.module}</td>
                <td className="mono">{r.dataHash?.slice(0, 20)}…</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
