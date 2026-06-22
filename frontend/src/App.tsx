import { Navigate, Route, Routes } from "react-router-dom";
import { getUser } from "./api";
import AuthPage from "./pages/AuthPage";
import BoardPage from "./pages/BoardPage";
import DashboardPage from "./pages/DashboardPage";
import MembersPage from "./pages/MembersPage";
import ProjectsPage from "./pages/ProjectsPage";
import WorkspacesPage from "./pages/WorkspacesPage";

function Protected({ children }: { children: React.ReactNode }) {
  return getUser() ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route path="/register" element={<AuthPage register />} />
      <Route path="/workspaces" element={<Protected><WorkspacesPage /></Protected>} />
      <Route path="/workspaces/:workspaceId" element={<Protected><ProjectsPage /></Protected>} />
      <Route path="/workspaces/:workspaceId/projects/:projectId" element={<Protected><BoardPage /></Protected>} />
      <Route path="/workspaces/:workspaceId/dashboard" element={<Protected><DashboardPage /></Protected>} />
      <Route path="/workspaces/:workspaceId/members" element={<Protected><MembersPage /></Protected>} />
      <Route path="*" element={<Navigate to={getUser() ? "/workspaces" : "/login"} replace />} />
    </Routes>
  );
}
