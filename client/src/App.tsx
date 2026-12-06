import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/modules/auth/AuthContext";
import { ProtectedRoute } from "@/modules/auth/ProtectedRoute";
import { getDashboardPathForRole } from "@/types/auth";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { LoginPage } from "@/pages/LoginPage";
import { AdminDashboardPage } from "@/pages/AdminDashboardPage";
import { ManagerDashboardPage } from "@/pages/ManagerDashboardPage";
import { EmployeeDashboardPage } from "@/pages/EmployeeDashboardPage";
import { UsersPage } from "@/pages/admin/UsersPage";
import { DepartmentsPage } from "@/pages/admin/DepartmentsPage";
import { TeamsPage } from "@/pages/admin/TeamsPage";
import { ProjectsPage } from "@/pages/admin/ProjectsPage";
import { ManagerTeamPage } from "@/pages/manager/ManagerTeamPage";

const queryClient = new QueryClient();

function RootRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-xs text-muted-foreground">
        Loading...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDashboardPathForRole(user.role)} replace />;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />

            <Route
              element={
                <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <DashboardShell />
                </ProtectedRoute>
              }
            >
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/users" element={<UsersPage />} />
              <Route path="/admin/departments" element={<DepartmentsPage />} />
              <Route path="/admin/teams" element={<TeamsPage />} />
              <Route path="/admin/projects" element={<ProjectsPage />} />
            </Route>

            <Route
              element={
                <ProtectedRoute allowedRoles={["MANAGER"]}>
                  <DashboardShell />
                </ProtectedRoute>
              }
            >
              <Route path="/manager" element={<ManagerDashboardPage />} />
              <Route path="/manager/team" element={<ManagerTeamPage />} />
              <Route path="/manager/projects" element={<ProjectsPage />} />
            </Route>

            <Route
              element={
                <ProtectedRoute allowedRoles={["EMPLOYEE"]}>
                  <DashboardShell />
                </ProtectedRoute>
              }
            >
              <Route path="/employee" element={<EmployeeDashboardPage />} />
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
      </AuthProvider>
    </QueryClientProvider>
  );
}
