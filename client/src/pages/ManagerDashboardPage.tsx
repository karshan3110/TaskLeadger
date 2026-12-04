import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ManagerDashboardData {
  stats: {
    teamCount: number;
    assignedCount: number;
    activeCount: number;
    pendingReviewCount: number;
    blockedCount: number;
    completedCount: number;
  };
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
      <p className="text-xs text-muted-foreground">Loading manager metrics...</p>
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
    { label: "Managed Teams", value: data.stats.teamCount },
    { label: "Assigned Tasks", value: data.stats.assignedCount },
    { label: "Active Tasks", value: data.stats.activeCount },
    { label: "Pending Reviews", value: data.stats.pendingReviewCount },
    { label: "Blocked Tasks", value: data.stats.blockedCount },
    { label: "Completed Tasks", value: data.stats.completedCount },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Manager Overview
        </h1>
        <p className="text-xs text-muted-foreground">
          Monitor authorized team workloads, active tasks, and pending reviews.
        </p>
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
    </div>
  );
}
