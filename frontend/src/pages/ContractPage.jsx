import { useEffect, useState } from "react";
import { BrowserProvider, Contract, toUtf8Bytes, keccak256 } from "ethers";
import { apiRequest } from "../api/client";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { Toast } from "../components/Toast";

const REGISTRY_ABI = [
  "function registerDataHash(bytes32 dataHash, string crop, string module) external returns (uint256)",
  "function verifyRecord(uint256 recordId, bytes32 recomputedHash) external",
  "function getRecord(uint256 recordId) external view returns (tuple(bytes32 dataHash, address registrant, string crop, string module, uint256 timestamp, bool verified))",
  "function recordCount() external view returns (uint256)",
  "event RecordRegistered(uint256 indexed recordId, bytes32 indexed dataHash, address indexed registrant, string crop, string module)",
];

export function ContractPage() {
  const [deployment, setDeployment] = useState(null);
  const [account, setAccount] = useState("");
  const [crop, setCrop] = useState("potato");
  const [module, setModule] = useState("price");
  const [dataPayload, setDataPayload] = useState('{"selling_price":20}');
  const [txLog, setTxLog] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ message: "", type: "info" });

  useEffect(() => {
    apiRequest("/contract/deployment")
      .then(setDeployment)
      .catch((err) => setToast({ message: err.message, type: "error" }))
      .finally(() => setLoading(false));
  }, []);

  async function connectWallet() {
    if (!window.ethereum) {
      setToast({ message: "Install MetaMask or run Hardhat local node", type: "error" });
      return;
    }
    const provider = new BrowserProvider(window.ethereum);
    const accounts = await provider.send("eth_requestAccounts", []);
    setAccount(accounts[0]);
    setToast({ message: `Connected: ${accounts[0]}`, type: "success" });
  }

  async function registerOnChain() {
    if (!deployment?.registryAddress) {
      setToast({ message: deployment?.message || "Contract not deployed", type: "error" });
      return;
    }
    try {
      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const registry = new Contract(deployment.registryAddress, REGISTRY_ABI, signer);
      const hash = keccak256(toUtf8Bytes(JSON.stringify({ crop, module, payload: JSON.parse(dataPayload) })));
      const tx = await registry.registerDataHash(hash, crop, module);
      setTxLog(`Submitted: ${tx.hash}`);
      const receipt = await tx.wait();
      setTxLog(`Confirmed in block ${receipt.blockNumber}`);
      setToast({ message: "Hash registered on-chain", type: "success" });
    } catch (err) {
      setToast({ message: err.shortMessage || err.message, type: "error" });
    }
  }

  if (loading) return <LoadingSpinner label="Loading contract info…" />;

  return (
    <div className="page">
      <header className="page-header">
        <h1>Smart Contract Integration</h1>
        <p className="muted">AgriculturalRegistry.sol via Ethers.js</p>
      </header>
      <Toast message={toast.message} type={toast.type} />

      <section className="card">
        <h2>Deployment</h2>
        <ul className="metrics-list">
          <li>Network: {deployment?.network ?? "—"}</li>
          <li>Registry: <code>{deployment?.registryAddress ?? "Not deployed"}</code></li>
          <li>Chain ID: {deployment?.chainId ?? "—"}</li>
        </ul>
        <p className="muted">
          Deploy: <code>cd contracts && npm install && npm run compile && npm run deploy</code>
        </p>
      </section>

      <section className="card">
        <h2>Interact with contract</h2>
        <button type="button" className="btn-secondary" onClick={connectWallet}>
          Connect wallet
        </button>
        {account ? <p className="muted">Account: {account}</p> : null}
        <label>Crop <input value={crop} onChange={(e) => setCrop(e.target.value)} /></label>
        <label>Module <input value={module} onChange={(e) => setModule(e.target.value)} /></label>
        <label>Off-chain payload<textarea rows={3} value={dataPayload} onChange={(e) => setDataPayload(e.target.value)} /></label>
        <button type="button" className="btn-primary" onClick={registerOnChain}>
          registerDataHash()
        </button>
        {txLog ? <p className="mono">{txLog}</p> : null}
      </section>

      <section className="card">
        <h2>Example (read-only)</h2>
        <pre className="code-block">{`const registry = new Contract(address, ABI, provider);
const count = await registry.recordCount();
const record = await registry.getRecord(1n);`}</pre>
      </section>
    </div>
  );
}
