import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface TeamItem {
  id: string;
  code: string | null;
  name: string;
  department: { name: string } | null;
  members: Array<{
    id: string;
    role: string;
    user: {
      id: string;
      employeeCode: string | null;
      name: string;
      email: string;
      role: string;
    };
  }>;
}

export function ManagerTeamPage() {
  const { data, isLoading } = useQuery<{ items: TeamItem[] }>({
    queryKey: ["teams", "manager"],
    queryFn: async () => (await api.get("/teams")).data,
  });

  if (isLoading) {
    return <p className="text-xs text-muted-foreground">Loading your teams...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">My Team</h1>
        <p className="text-xs text-muted-foreground">
          Authorized teams and members within your management scope.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {data?.items.map((team) => (
          <Card key={team.id}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-base">{team.name}</CardTitle>
                <p className="text-xs text-muted-foreground">
                  {team.department?.name ?? "No department"}
                </p>
              </div>
              <Badge variant="outline">{team.members.length} members</Badge>
            </CardHeader>
            <CardContent className="divide-y divide-border text-xs">
              {team.members.map((m) => (
                <div key={m.id} className="flex items-center justify-between py-2">
                  <div>
                    <span className="font-medium">{m.user.name}</span>
                    <span className="ml-2 text-muted-foreground">
                      {m.user.email}
                    </span>
                  </div>
                  <Badge variant={m.role === "MANAGER" ? "default" : "secondary"}>
                    {m.role}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
