import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Archive, Plus, Search } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface DepartmentItem {
  id: string;
  code: string | null;
  name: string;
  description: string | null;
  isActive: boolean;
  head: { id: string; name: string; email: string } | null;
  _count: { teams: number; members: number; projects: number };
}

export function DepartmentsPage() {
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [headId, setHeadId] = useState("");

  const { data } = useQuery<{ items: DepartmentItem[] }>({
    queryKey: ["departments", q],
    queryFn: async () =>
      (await api.get("/departments", { params: { ...(q ? { q } : {}) } })).data,
  });

  const { data: managersData } = useQuery<{
    items: Array<{ id: string; name: string; role: string }>;
  }>({
    queryKey: ["users", "managers-for-dept"],
    queryFn: async () =>
      (await api.get("/users", { params: { role: "MANAGER", status: "active", pageSize: 100 } })).data,
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post("/departments", {
        code,
        name,
        description: description || undefined,
        headId: headId || null,
      });
      toast.success(`Department "${name}" created`);
      setCode("");
      setName("");
      setDescription("");
      setHeadId("");
      await queryClient.invalidateQueries({ queryKey: ["departments"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? "Failed to create department";
      toast.error(msg);
    }
  }

  async function handleArchive(dept: DepartmentItem) {
    try {
      await api.post(`/departments/${dept.id}/archive`);
      toast.success(`Archived ${dept.name}`);
      await queryClient.invalidateQueries({ queryKey: ["departments"] });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? "Cannot archive department";
      toast.error(msg);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Departments</h1>
        <p className="text-xs text-muted-foreground">
          Create organizational departments, assign leadership, and manage department lifecycle.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Department</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <Input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Code (e.g. PRD)"
            />
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Department Name"
            />
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description (optional)"
            />
            <select
              aria-label="Department Head"
              className="h-9 rounded-md border border-input bg-background px-3 text-xs"
              value={headId}
              onChange={(e) => setHeadId(e.target.value)}
            >
              <option value="">No Department Head</option>
              {managersData?.items.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <div>
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" />
                Create Department
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4 space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search departments..."
              className="pl-8"
            />
          </div>

          <div className="divide-y divide-border text-xs">
            {data?.items.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold">{d.code ?? "DEPT"}</span>
                    <span className="font-medium text-foreground">{d.name}</span>
                    <Badge variant={d.isActive ? "default" : "secondary"}>
                      {d.isActive ? "Active" : "Archived"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-muted-foreground">
                    Head: {d.head?.name ?? "Unassigned"} · {d._count.teams} teams ·{" "}
                    {d._count.members} members
                  </p>
                </div>
                {d.isActive && (
                  <Button variant="outline" size="sm" onClick={() => void handleArchive(d)}>
                    <Archive className="h-3.5 w-3.5" />
                    Archive
                  </Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
