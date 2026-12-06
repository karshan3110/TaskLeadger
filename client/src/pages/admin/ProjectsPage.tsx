import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Archive, Plus, Search } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ProjectItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status: "PLANNED" | "ACTIVE" | "ON_HOLD" | "COMPLETED" | "ARCHIVED";
  startDate: string | null;
  expectedEndDate: string | null;
  team: { id: string; code: string | null; name: string };
  department: { id: string; name: string } | null;
  projectManager: { id: string; name: string } | null;
}

export function ProjectsPage() {
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [teamId, setTeamId] = useState("");
  const [priority, setPriority] = useState<"LOW" | "MEDIUM" | "HIGH" | "CRITICAL">("MEDIUM");
  const [status, setStatus] = useState<"PLANNED" | "ACTIVE" | "ON_HOLD" | "COMPLETED">("ACTIVE");
  const [startDate, setStartDate] = useState("");
  const [expectedEndDate, setExpectedEndDate] = useState("");

  const { data: projectsData } = useQuery<{ items: ProjectItem[] }>({
    queryKey: ["projects", q, statusFilter],
    queryFn: async () =>
      (
        await api.get("/projects", {
          params: {
            ...(q ? { q } : {}),
            ...(statusFilter ? { status: statusFilter } : {}),
          },
        })
      ).data,
  });

  const { data: teamsData } = useQuery<{
    items: Array<{ id: string; name: string }>;
  }>({
    queryKey: ["teams", "for-projects"],
    queryFn: async () =>
      (await api.get("/teams", { params: { status: "active", pageSize: 100 } })).data,
  });

  const activeTeams = teamsData?.items ?? [];
  const effectiveTeamId = teamId || activeTeams[0]?.id || "";

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["projects"] });
    await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post("/projects", {
        name,
        description: description || undefined,
        teamId: effectiveTeamId,
        priority,
        status,
        startDate: startDate ? new Date(startDate).toISOString() : null,
        expectedEndDate: expectedEndDate
          ? new Date(expectedEndDate).toISOString()
          : null,
      });
      toast.success(`Project "${name}" created`);
      setName("");
      setDescription("");
      await refresh();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? "Failed to create project";
      toast.error(msg);
    }
  }

  async function handleStatusChange(
    id: string,
    nextStatus: ProjectItem["status"]
  ) {
    try {
      await api.patch(`/projects/${id}`, { status: nextStatus });
      toast.success(`Project status updated to ${nextStatus}`);
      await refresh();
    } catch {
      toast.error("Failed to update project status");
    }
  }

  async function handleArchive(id: string) {
    try {
      await api.post(`/projects/${id}/archive`);
      toast.success("Project archived");
      await refresh();
    } catch {
      toast.error("Failed to archive project");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Projects</h1>
        <p className="text-xs text-muted-foreground">
          Create and manage team-associated projects, timelines, and statuses.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Project</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Project Name"
            />
            <select
              aria-label="Team"
              className="h-9 rounded-md border border-input bg-background px-3 text-xs"
              value={effectiveTeamId}
              onChange={(e) => setTeamId(e.target.value)}
            >
              {activeTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Priority"
              className="h-9 rounded-md border border-input bg-background px-3 text-xs"
              value={priority}
              onChange={(e) =>
                setPriority(e.target.value as ProjectItem["priority"])
              }
            >
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
            <select
              aria-label="Status"
              className="h-9 rounded-md border border-input bg-background px-3 text-xs"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "PLANNED" | "ACTIVE" | "ON_HOLD" | "COMPLETED")
              }
            >
              <option value="PLANNED">PLANNED</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="ON_HOLD">ON_HOLD</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
            <Input
              type="date"
              aria-label="Start date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              type="date"
              aria-label="Expected end date"
              value={expectedEndDate}
              onChange={(e) => setExpectedEndDate(e.target.value)}
            />
            <Input
              className="sm:col-span-2 lg:col-span-3"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Project description (optional)"
            />
            <div>
              <Button type="submit" size="sm" disabled={!effectiveTeamId}>
                <Plus className="h-4 w-4" />
                Create Project
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search projects..."
                className="pl-8"
              />
            </div>
            <select
              aria-label="Filter by status"
              className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="PLANNED">PLANNED</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="ON_HOLD">ON_HOLD</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </select>
          </div>

          <div className="divide-y divide-border text-xs">
            {projectsData?.items.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold">{p.code}</span>
                    <span className="font-medium text-foreground">{p.name}</span>
                    <Badge variant="outline">{p.priority}</Badge>
                    <Badge variant={p.status === "ACTIVE" ? "default" : "secondary"}>
                      {p.status}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-muted-foreground">
                    Team: {p.team.name}
                    {p.department ? ` · ${p.department.name}` : ""}
                    {p.projectManager ? ` · PM: ${p.projectManager.name}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Status for ${p.code}`}
                    className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                    value={p.status}
                    onChange={(e) =>
                      void handleStatusChange(
                        p.id,
                        e.target.value as ProjectItem["status"]
                      )
                    }
                  >
                    <option value="PLANNED">PLANNED</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="ON_HOLD">ON_HOLD</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                  {p.status !== "ARCHIVED" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleArchive(p.id)}
                    >
                      <Archive className="h-3.5 w-3.5" />
                      Archive
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {projectsData?.items.length === 0 && (
              <p className="py-6 text-center text-muted-foreground">
                No projects found.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
