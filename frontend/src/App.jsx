import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ZkpWorkflowPage } from "./pages/ZkpWorkflowPage";
import { MultiChainPage } from "./pages/MultiChainPage";
import { DataStoragePage } from "./pages/DataStoragePage";
import { SecurityPage } from "./pages/SecurityPage";
import { ContractPage } from "./pages/ContractPage";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<ProtectedRoute permission="dashboard"><DashboardPage /></ProtectedRoute>} />
            <Route path="zkp" element={<ProtectedRoute permission="zkp"><ZkpWorkflowPage /></ProtectedRoute>} />
            <Route path="chains" element={<ProtectedRoute permission="chains-view"><MultiChainPage /></ProtectedRoute>} />
            <Route path="data" element={<DataStoragePage />} />
            <Route path="security" element={<ProtectedRoute permission="security"><SecurityPage /></ProtectedRoute>} />
            <Route path="contract" element={<ProtectedRoute permission="contract"><ContractPage /></ProtectedRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
