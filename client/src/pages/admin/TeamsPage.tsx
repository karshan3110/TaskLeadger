import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Archive, Plus, Trash2, UserPlus } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface TeamItem {
  id: string;
  code: string | null;
  name: string;
  isActive: boolean;
  department: { id: string; name: string } | null;
  members: Array<{
    id: string;
    role: "MANAGER" | "MEMBER";
    user: { id: string; name: string; email: string; role: string };
  }>;
  _count: { projects: number };
}

export function TeamsPage() {
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [assignMap, setAssignMap] = useState<
    Record<string, { userId: string; role: "MANAGER" | "MEMBER" }>
  >({});

  const { data: teamsData } = useQuery<{ items: TeamItem[] }>({
    queryKey: ["teams"],
    queryFn: async () => (await api.get("/teams", { params: { pageSize: 100 } })).data,
  });

  const { data: deptsData } = useQuery<{
    items: Array<{ id: string; name: string }>;
  }>({
    queryKey: ["departments", "for-teams"],
    queryFn: async () =>
      (await api.get("/departments", { params: { status: "active", pageSize: 100 } })).data,
  });

  const { data: usersData } = useQuery<{
    items: Array<{ id: string; name: string; role: string }>;
  }>({
    queryKey: ["users", "for-teams"],
    queryFn: async () =>
      (await api.get("/users", { params: { status: "active", pageSize: 100 } })).data,
  });

  const activeUsers = usersData?.items ?? [];

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["teams"] });
    await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  }

  async function handleCreateTeam(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post("/teams", {
        code,
        name,
        departmentId: departmentId || null,
      });
      toast.success(`Team "${name}" created`);
      setCode("");
      setName("");
      await refresh();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? "Failed to create team";
      toast.error(msg);
    }
  }

  async function handleAssign(teamId: string) {
    const sel = assignMap[teamId] ?? {
      userId: activeUsers[0]?.id ?? "",
      role: "MEMBER" as const,
    };
    if (!sel.userId) return;
    try {
      await api.post(`/teams/${teamId}/members`, sel);
      toast.success("Member assigned to team");
      await refresh();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? "Failed to assign member";
      toast.error(msg);
    }
  }

  async function handleRemove(teamId: string, userId: string) {
    try {
      await api.delete(`/teams/${teamId}/members/${userId}`);
      toast.success("Removed from team");
      await refresh();
    } catch {
      toast.error("Failed to remove member");
    }
  }

  async function handleArchive(teamId: string) {
    try {
      await api.post(`/teams/${teamId}/archive`);
      toast.success("Team archived");
      await refresh();
    } catch {
      toast.error("Failed to archive team");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Teams</h1>
        <p className="text-xs text-muted-foreground">
          Create teams, associate departments, and assign authorized managers and employees.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Team</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateTeam} className="flex flex-wrap gap-2 text-xs">
            <Input
              required
              className="w-36"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Code (PLAT)"
            />
            <Input
              required
              className="flex-1 min-w-[180px]"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Team Name"
            />
            <select
              aria-label="Department"
              className="h-9 rounded-md border border-input bg-background px-3 text-xs"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
            >
              <option value="">No Department</option>
              {deptsData?.items.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4" />
              Create Team
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {teamsData?.items.map((team) => {
          const sel = assignMap[team.id] ?? {
            userId: activeUsers[0]?.id ?? "",
            role: "MEMBER" as const,
          };
          return (
            <Card key={team.id}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="text-base">
                    <span className="font-mono text-xs text-muted-foreground mr-2">
                      {team.code ?? "TEAM"}
                    </span>
                    {team.name}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {team.department?.name ?? "Unassigned Dept"} ·{" "}
                    {team._count.projects} projects
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={team.isActive ? "outline" : "secondary"}>
                    {team.isActive ? `${team.members.length} members` : "Archived"}
                  </Badge>
                  {team.isActive && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => void handleArchive(team.id)}
                      title="Archive team"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-3 text-xs">
                <div className="divide-y divide-border rounded-md border border-border">
                  {team.members.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between px-3 py-2"
                    >
                      <span>
                        <span className="font-medium">{m.user.name}</span>{" "}
                        <span className="text-muted-foreground">({m.user.email})</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <Badge variant={m.role === "MANAGER" ? "default" : "secondary"}>
                          {m.role}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => void handleRemove(team.id, m.user.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {team.members.length === 0 && (
                    <p className="px-3 py-3 text-muted-foreground">
                      No members assigned yet.
                    </p>
                  )}
                </div>

                {team.isActive && activeUsers.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    <select
                      aria-label={`Select user for ${team.name}`}
                      className="h-8 flex-1 rounded-md border border-input bg-background px-2 text-xs"
                      value={sel.userId}
                      onChange={(e) =>
                        setAssignMap((prev) => ({
                          ...prev,
                          [team.id]: { ...sel, userId: e.target.value },
                        }))
                      }
                    >
                      {activeUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.role})
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={`Select role for ${team.name}`}
                      className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                      value={sel.role}
                      onChange={(e) =>
                        setAssignMap((prev) => ({
                          ...prev,
                          [team.id]: {
                            ...sel,
                            role: e.target.value as "MANAGER" | "MEMBER",
                          },
                        }))
                      }
                    >
                      <option value="MEMBER">MEMBER</option>
                      <option value="MANAGER">MANAGER</option>
                    </select>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleAssign(team.id)}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Assign
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
