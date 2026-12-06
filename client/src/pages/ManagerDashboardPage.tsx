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

interface ManagerDashboardData {
  stats: {
    teamCount: number;
    teamMemberCount: number;
    activeProjectCount: number;
  };
  teams: Array<{
    id: string;
    code: string | null;
    name: string;
    departmentName: string | null;
    memberCount: number;
    projectCount: number;
  }>;
}

export function ManagerDashboardPage() {
  const { data, isLoading, isError } = useQuery<ManagerDashboardData>({
    queryKey: ["dashboard", "manager"],
    queryFn: async () => {
      const res = await api.get<ManagerDashboardData>("/dashboard/manager");
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <p className="text-xs text-muted-foreground">
        Loading manager metrics...
      </p>
    );
  }
  if (isError || !data) {
    return (
      <p className="text-xs text-destructive">
        Failed to load manager overview.
      </p>
    );
  }

  const cards = [
    { label: "Authorized Teams", value: data.stats.teamCount },
    { label: "Team Members", value: data.stats.teamMemberCount },
    { label: "Active Projects", value: data.stats.activeProjectCount },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Manager Overview
        </h1>
        <p className="text-xs text-muted-foreground">
          Monitor your authorized teams and active projects.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-2xl font-bold">{stat.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Teams</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border text-xs">
          {data.teams.length === 0 ? (
            <p className="text-muted-foreground">
              No teams assigned to you yet.
            </p>
          ) : (
            data.teams.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between py-2.5"
              >
                <div>
                  <span className="font-mono text-muted-foreground mr-2">
                    {t.code ?? "TEAM"}
                  </span>
                  <span className="font-medium">{t.name}</span>
                  {t.departmentName && (
                    <span className="ml-2 text-muted-foreground">
                      · {t.departmentName}
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <Badge variant="secondary">{t.memberCount} members</Badge>
                  <Badge variant="outline">{t.projectCount} projects</Badge>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
