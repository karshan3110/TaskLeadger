import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatPaiseToInr } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AdminDashboardData {
  stats: {
    employeeCount: number;
    managerCount: number;
    projectCount: number;
    activeTaskCount: number;
    completedTaskCount: number;
    pendingReviewCount: number;
  };
  activePolicy: { version: number; conversionRatePaise: number };
  recentAuditLogs: Array<{
    id: string;
    action: string;
    entityType: string;
    actorName: string;
    createdAt: string;
  }>;
}

export function AdminDashboardPage() {
  const { data, isLoading, isError } = useQuery<AdminDashboardData>({
    queryKey: ["dashboard", "admin"],
    queryFn: async () => {
      const res = await api.get<AdminDashboardData>("/dashboard/admin");
      return res.data;
    },
  });

  if (isLoading) {
    return <p className="text-xs text-muted-foreground">Loading admin metrics...</p>;
  }
  if (isError || !data) {
    return (
      <p className="text-xs text-destructive">Failed to load admin overview.</p>
    );
  }

  const cards = [
    { label: "Active Employees", value: data.stats.employeeCount },
    { label: "Active Managers", value: data.stats.managerCount },
    { label: "Active Projects", value: data.stats.projectCount },
    { label: "Active Tasks", value: data.stats.activeTaskCount },
    { label: "Pending Reviews", value: data.stats.pendingReviewCount },
    { label: "Completed Tasks", value: data.stats.completedTaskCount },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Admin Overview</h1>
          <p className="text-xs text-muted-foreground">
            Organization-wide workforce, project, and credit policy status.
          </p>
        </div>
        <Badge variant="outline">
          Policy v{data.activePolicy.version} · 1 CP ={" "}
          {formatPaiseToInr(data.activePolicy.conversionRatePaise)}
        </Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
          <CardTitle>Recent Audit Activity</CardTitle>
          <CardDescription>
            Real-time security and operational events in your organization.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.recentAuditLogs.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No audit events recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {data.recentAuditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <div>
                    <span className="font-medium">{log.action}</span>
                    <span className="ml-2 text-muted-foreground">
                      {log.entityType} ({log.actorName})
                    </span>
                  </div>
                  <span className="text-muted-foreground">
                    {log.createdAt.slice(0, 19).replace("T", " ")} UTC
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
