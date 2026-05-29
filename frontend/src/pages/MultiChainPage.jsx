import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { Toast } from "../components/Toast";

export function MultiChainPage() {
  const [chains, setChains] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ text: "", type: "info" });
  const [proofJson, setProofJson] = useState("");
  const [signalsJson, setSignalsJson] = useState("");
  const [module, setModule] = useState("price");

  useEffect(() => {
    apiRequest("/chains")
      .then(setChains)
      .catch((err) => setMessage({ text: err.message, type: "error" }))
      .finally(() => setLoading(false));
  }, []);

  async function handleCrossVerify() {
    try {
      const proof = JSON.parse(proofJson);
      const publicSignals = JSON.parse(signalsJson);
      const result = await apiRequest("/chains/cross-verify", {
        method: "POST",
        body: JSON.stringify({
          sourceChain: "farmer-chain",
          targetChain: "market-chain",
          module,
          proof,
          publicSignals,
        }),
      });
      setMessage({
        text: `Cross-chain ${result.status}: ZKP ${result.zkpValid ? "valid" : "invalid"}`,
        type: result.zkpValid ? "success" : "error",
      });
      const updated = await apiRequest("/chains");
      setChains(updated);
    } catch (err) {
      setMessage({ text: err.message, type: "error" });
    }
  }

  if (loading) return <LoadingSpinner label="Loading chain state…" />;

  return (
    <div className="page">
      <header className="page-header">
        <h1>Multi-Chain Architecture</h1>
        <p className="muted">Farmer Chain ↔ Market Chain cross-verification with ZKPs</p>
      </header>
      <Toast message={message.text} type={message.type} />

      <div className="chain-flow">
        <div className="chain-node farmer">
          <h3>{chains?.farmerChain?.name}</h3>
          <p>Network ID {chains?.farmerChain?.networkId}</p>
          <strong>{chains?.farmerChain?.blocks?.length ?? 0}</strong>
          <span>anchored proofs</span>
        </div>
        <div className="chain-arrow">ZKP cross-verify →</div>
        <div className="chain-node market">
          <h3>{chains?.marketChain?.name}</h3>
          <p>Network ID {chains?.marketChain?.networkId}</p>
          <strong>{chains?.marketChain?.blocks?.length ?? 0}</strong>
          <span>anchored proofs</span>
        </div>
      </div>

      <div className="card-grid">
        <section className="card">
          <h2>Farmer Chain blocks</h2>
          <table>
            <thead>
              <tr><th>Height</th><th>Proof hash</th><th>Module</th></tr>
            </thead>
            <tbody>
              {(chains?.farmerChain?.blocks || []).slice(-5).reverse().map((b) => (
                <tr key={b.height}>
                  <td>{b.height}</td>
                  <td className="mono">{b.proofHash?.slice(0, 16)}…</td>
                  <td>{b.metadata?.module}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="card">
          <h2>Cross-chain verifications</h2>
          <table>
            <thead>
              <tr><th>Route</th><th>Status</th><th>ZKP</th></tr>
            </thead>
            <tbody>
              {(chains?.crossChainProofs || []).slice(0, 8).map((entry) => (
                <tr key={entry.id}>
                  <td>{entry.sourceChain} → {entry.targetChain}</td>
                  <td><span className={`pill ${entry.status}`}>{entry.status}</span></td>
                  <td>{entry.zkpValid ? "valid" : "invalid"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="card">
        <h2>Simulate cross-chain verification</h2>
        <label>
          Module
          <select value={module} onChange={(e) => setModule(e.target.value)}>
            <option value="price">price</option>
            <option value="organic">organic</option>
            <option value="yield">yield</option>
            <option value="inventory">inventory</option>
            <option value="storage">storage</option>
          </select>
        </label>
        <label>
          Proof JSON
          <textarea rows={4} value={proofJson} onChange={(e) => setProofJson(e.target.value)} placeholder='Paste proof from ZKP workflow' />
        </label>
        <label>
          Public signals JSON
          <textarea rows={3} value={signalsJson} onChange={(e) => setSignalsJson(e.target.value)} />
        </label>
        <button type="button" className="btn-primary" onClick={handleCrossVerify}>
          Run cross-chain verify
        </button>
      </section>
    </div>
  );
}
