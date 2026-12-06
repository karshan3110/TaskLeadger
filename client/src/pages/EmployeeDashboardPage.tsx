import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface EmployeeDashboardData {
  profile: {
    employeeCode: string | null;
    jobTitle: string | null;
    department: { id: string; name: string; code: string | null } | null;
    reportingManager: {
      id: string;
      name: string;
      email: string;
      jobTitle: string | null;
    } | null;
  };
  teams: Array<{
    id: string;
    code: string | null;
    name: string;
    role: string;
  }>;
  projects: Array<{
    id: string;
    code: string;
    name: string;
    status: string;
    priority: string;
  }>;
}

export function EmployeeDashboardPage() {
  const { data, isLoading, isError } = useQuery<EmployeeDashboardData>({
    queryKey: ["dashboard", "employee"],
    queryFn: async () => {
      const res = await api.get<EmployeeDashboardData>("/dashboard/employee");
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <p className="text-xs text-muted-foreground">
        Loading employee overview...
      </p>
    );
  }
  if (isError || !data) {
    return (
      <p className="text-xs text-destructive">
        Failed to load employee overview.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Employee Overview
        </h1>
        <p className="text-xs text-muted-foreground">
          Your organizational assignment, reporting manager, and authorized projects.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Assigned Department</CardDescription>
            <CardTitle className="text-base">
              {data.profile.department
                ? `${data.profile.department.name}${data.profile.department.code ? ` (${data.profile.department.code})` : ""}`
                : "Unassigned"}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Reporting Manager</CardDescription>
            <CardTitle className="text-base">
              {data.profile.reportingManager
                ? data.profile.reportingManager.name
                : "Unassigned"}
            </CardTitle>
            {data.profile.reportingManager && (
              <p className="text-xs text-muted-foreground">
                {data.profile.reportingManager.email}
              </p>
            )}
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Employee ID & Designation</CardDescription>
            <CardTitle className="text-base">
              {data.profile.employeeCode ?? "Not assigned"}
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {data.profile.jobTitle ?? "—"}
            </p>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Assigned Teams</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border text-xs">
            {data.teams.length === 0 ? (
              <p className="text-muted-foreground">No teams assigned.</p>
            ) : (
              data.teams.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between py-2"
                >
                  <span className="font-medium">{t.name}</span>
                  <Badge variant="secondary">{t.role}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Authorized Projects</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border text-xs">
            {data.projects.length === 0 ? (
              <p className="text-muted-foreground">No active projects.</p>
            ) : (
              data.projects.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-2"
                >
                  <div>
                    <span className="font-mono text-muted-foreground mr-2">
                      {p.code}
                    </span>
                    <span className="font-medium">{p.name}</span>
                  </div>
                  <Badge variant="outline">{p.status}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
