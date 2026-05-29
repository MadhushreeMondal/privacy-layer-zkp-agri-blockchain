import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const NAV = [
  { to: "/dashboard", label: "Dashboard", permissions: ["dashboard"] },
  { to: "/zkp", label: "ZKP Workflow", permissions: ["zkp"] },
  { to: "/chains", label: "Multi-Chain", permissions: ["chains-view"] },
  {
    to: "/data",
    label: "Data Storage",
    permissions: ["data-register", "data-verify", "data-view", "data-view-own"],
  },
  { to: "/security", label: "Security Lab", permissions: ["security"] },
  { to: "/contract", label: "Smart Contract", permissions: ["contract"] },
];

function canAccess(hasPermission, permissions) {
  return permissions.some((p) => hasPermission(p));
}

export function Layout() {
  const { user, logout, hasPermission } = useAuth();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">⬡</span>
          <div>
            <strong>Agri-ZKP</strong>
            <small>Research Platform</small>
          </div>
        </div>
        <nav>
          {NAV.filter((item) => canAccess(hasPermission, item.permissions)).map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? "active" : "")}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="user-card">
          <p className="user-name">{user?.name}</p>
          <p className="user-role">{user?.role}</p>
          <button type="button" className="btn-secondary" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
