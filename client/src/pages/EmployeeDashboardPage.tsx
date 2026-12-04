import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatPaiseToInr } from "@/lib/utils";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface EmployeeDashboardData {
  stats: {
    assignedCount: number;
    activeCount: number;
    pendingReviewCount: number;
    completedCount: number;
    approvedCredits: number;
    approvedMonetaryPaise: number;
  };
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
      <p className="text-xs text-muted-foreground">Loading employee metrics...</p>
    );
  }
  if (isError || !data) {
    return (
      <p className="text-xs text-destructive">
        Failed to load employee overview.
      </p>
    );
  }

  const cards = [
    { label: "Assigned Tasks", value: data.stats.assignedCount },
    { label: "Active Tasks (WIP)", value: data.stats.activeCount },
    { label: "Pending Review", value: data.stats.pendingReviewCount },
    { label: "Completed Tasks", value: data.stats.completedCount },
    { label: "Approved Credits", value: `${data.stats.approvedCredits} CP` },
    {
      label: "Estimated Incentives",
      value: formatPaiseToInr(data.stats.approvedMonetaryPaise),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Employee Overview
        </h1>
        <p className="text-xs text-muted-foreground">
          Track assigned tasks, work in progress, and verified credit earnings.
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
