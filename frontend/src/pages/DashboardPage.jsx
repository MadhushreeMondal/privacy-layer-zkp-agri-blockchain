import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { apiRequest } from "../api/client";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { Toast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";

export function DashboardPage() {
  const { hasPermission } = useAuth();
  const [stats, setStats] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const analyticsPath = hasPermission("analytics")
          ? "/analytics/dashboard"
          : "/analytics/dashboard/public";
        const [dashboard, performance] = await Promise.all([
          apiRequest(analyticsPath),
          apiRequest("/metrics/performance/summary"),
        ]);
        setStats(dashboard);
        setMetrics(performance);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [hasPermission]);

  if (loading) return <LoadingSpinner label="Loading analytics…" />;

  return (
    <div className="page">
      <header className="page-header">
        <h1>Analytics Dashboard</h1>
        <p className="muted">Crop production, pricing, storage, and verification statistics</p>
      </header>
      <Toast message={error} type="error" />

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Crops tracked</span>
          <strong>{stats?.summary?.cropCount ?? 0}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">ZKP modules</span>
          <strong>{stats?.summary?.moduleCount ?? 0}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Valid verification rate</span>
          <strong>{stats?.summary?.validRate ?? 0}%</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Avg proof time</span>
          <strong>{metrics?.avgGenerationTimeMs ?? 0} ms</strong>
        </div>
      </div>

      <div className="chart-grid">
        <section className="card">
          <h2>Production trends (min yield)</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={stats?.productionTrends || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="crop" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="minYield" fill="#16a34a" name="Min yield" />
              <Bar dataKey="inventory" fill="#2563eb" name="Inventory req." />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="card">
          <h2>Price analysis</h2>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={stats?.priceAnalysis || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="crop" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="minPrice" stroke="#ca8a04" name="Min price" />
              <Line type="monotone" dataKey="maxPrice" stroke="#dc2626" name="Max price" />
            </LineChart>
          </ResponsiveContainer>
        </section>

        <section className="card">
          <h2>Storage temperature ranges</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={stats?.storageInfo || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="crop" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="tempMin" fill="#0ea5e9" name="Min °C" />
              <Bar dataKey="tempMax" fill="#7c3aed" name="Max °C" />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="card">
          <h2>Performance metrics</h2>
          <ul className="metrics-list">
            <li>Proofs generated: {metrics?.totalProofsGenerated ?? 0}</li>
            <li>Proofs verified: {metrics?.totalProofsVerified ?? 0}</li>
            <li>Avg generation: {metrics?.avgGenerationTimeMs ?? 0} ms</li>
            <li>Avg verification: {metrics?.avgVerificationTimeMs ?? 0} ms</li>
            <li>Last proof size: {metrics?.lastProofSizeBytes ?? "—"} bytes</li>
            <li>Last witness size: {metrics?.lastWitnessSizeBytes ?? "—"} bytes</li>
            <li>Dataset size: {metrics?.lastDatasetSizeBytes ?? "—"} bytes</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
