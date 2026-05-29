import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Toast } from "../components/Toast";

const DEMO_USERS = [
  { username: "farmer", password: "farmer123", role: "Farmer" },
  { username: "distributor", password: "dist123", role: "Distributor" },
  { username: "retailer", password: "retail123", role: "Retailer" },
  { username: "regulator", password: "reg123", role: "Regulator" },
];

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const [username, setUsername] = useState("farmer");
  const [password, setPassword] = useState("farmer123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  function quickLogin(credentials) {
    setUsername(credentials.username);
    setPassword(credentials.password);
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Agri-ZKP Research Platform</h1>
        <p className="muted">Privacy-preserving agricultural compliance with zero-knowledge proofs</p>
        <form onSubmit={handleSubmit}>
          <label>
            Username
            <input value={username} onChange={(e) => setUsername(e.target.value)} required />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <Toast message={error} type="error" />
        <div className="demo-users">
          <p className="muted">Demo accounts</p>
          <div className="demo-grid">
            {DEMO_USERS.map((entry) => (
              <button
                key={entry.username}
                type="button"
                className="btn-secondary"
                onClick={() => quickLogin(entry)}
              >
                {entry.role}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
