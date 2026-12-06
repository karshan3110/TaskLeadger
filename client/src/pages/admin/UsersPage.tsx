import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/modules/auth/AuthContext";
import { Role } from "@/types/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface UserItem {
  id: string;
  employeeCode: string | null;
  email: string;
  name: string;
  role: Role;
  jobTitle: string | null;
  departmentId: string | null;
  reportingManagerId: string | null;
  isActive: boolean;
  wipLimit: number;
  sessionVersion: number;
  department: { id: string; name: string; code: string | null } | null;
  reportingManager: { id: string; name: string; email: string } | null;
  teamMemberships: Array<{
    team: { id: string; name: string; code: string | null };
    role: string;
  }>;
}

interface UsersResponse {
  items: UserItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [page, setPage] = useState(1);

  const [showCreate, setShowCreate] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [resetTarget, setResetTarget] = useState<UserItem | null>(null);
  const [newPassword, setNewPassword] = useState("");

  // Create form state
  const [employeeCode, setEmployeeCode] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("EMPLOYEE");
  const [jobTitle, setJobTitle] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [reportingManagerId, setReportingManagerId] = useState("");

  const { data, isLoading } = useQuery<UsersResponse>({
    queryKey: ["users", q, roleFilter, deptFilter, statusFilter, sortBy, page],
    queryFn: async () => {
      const res = await api.get<UsersResponse>("/users", {
        params: {
          page,
          pageSize: 10,
          sortBy,
          sortOrder: sortBy === "createdAt" ? "desc" : "asc",
          ...(q ? { q } : {}),
          ...(roleFilter ? { role: roleFilter } : {}),
          ...(deptFilter ? { departmentId: deptFilter } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
        },
      });
      return res.data;
    },
  });

  const { data: deptsData } = useQuery<{
    items: Array<{ id: string; name: string }>;
  }>({
    queryKey: ["departments", "options"],
    queryFn: async () => (await api.get("/departments", { params: { pageSize: 100 } })).data,
  });

  const { data: teamsData } = useQuery<{
    items: Array<{ id: string; name: string }>;
  }>({
    queryKey: ["teams", "options"],
    queryFn: async () => (await api.get("/teams", { params: { pageSize: 100 } })).data,
  });

  const { data: managersData } = useQuery<UsersResponse>({
    queryKey: ["users", "managers-options"],
    queryFn: async () =>
      (await api.get("/users", { params: { role: "MANAGER", status: "active", pageSize: 100 } })).data,
  });

  function refreshAll() {
    void queryClient.invalidateQueries({ queryKey: ["users"] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post("/users", {
        employeeCode,
        name,
        email,
        password,
        role,
        jobTitle: jobTitle || undefined,
        departmentId: departmentId || null,
        teamId: teamId || null,
        reportingManagerId: reportingManagerId || null,
      });
      toast.success(`Created account for ${email}`);
      setShowCreate(false);
      setEmployeeCode("");
      setName("");
      setEmail("");
      setPassword("");
      setJobTitle("");
      refreshAll();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? "Failed to create user";
      toast.error(msg);
    }
  }

  async function handleEditSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await api.patch(`/users/${editingUser.id}`, {
        name: editingUser.name,
        jobTitle: editingUser.jobTitle,
        role: editingUser.role,
        departmentId: editingUser.departmentId || null,
        reportingManagerId: editingUser.reportingManagerId || null,
      });
      toast.success(`Updated ${editingUser.email}`);
      setEditingUser(null);
      refreshAll();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? "Failed to update user";
      toast.error(msg);
    }
  }

  async function handleToggleActive(u: UserItem) {
    const action = u.isActive ? "deactivate" : "activate";
    if (
      u.isActive &&
      !window.confirm(`Deactivate ${u.email} and revoke all active sessions?`)
    ) {
      return;
    }
    try {
      await api.post(`/users/${u.id}/${action}`);
      toast.success(
        u.isActive ? `Deactivated ${u.email}` : `Activated ${u.email}`
      );
      refreshAll();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? "Action failed";
      toast.error(msg);
    }
  }

  async function handleRevokeSessions(u: UserItem) {
    try {
      await api.post(`/users/${u.id}/revoke-sessions`);
      toast.success(`Revoked sessions for ${u.email}`);
      refreshAll();
    } catch {
      toast.error("Failed to revoke sessions");
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    try {
      await api.post(`/users/${resetTarget.id}/reset-password`, {
        newPassword,
        mustChangePassword: true,
      });
      toast.success(`Password reset & sessions revoked for ${resetTarget.email}`);
      setResetTarget(null);
      setNewPassword("");
      refreshAll();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? "Failed to reset password";
      toast.error(msg);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            User Management
          </h1>
          <p className="text-xs text-muted-foreground">
            Provision accounts, manage organizational hierarchy, and enforce session security.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowCreate((v) => !v)}>
          <Plus className="h-4 w-4" />
          {showCreate ? "Cancel" : "Create User"}
        </Button>
      </div>

      {showCreate && (
        <Card>
          <CardHeader>
            <CardTitle>Provision New Account</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCreate}
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs"
            >
              <div className="space-y-1">
                <label className="font-medium">Employee ID *</label>
                <Input
                  required
                  value={employeeCode}
                  onChange={(e) => setEmployeeCode(e.target.value.toUpperCase())}
                  placeholder="TL-EMP-010"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">Full Name *</label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">Work Email *</label>
                <Input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jane@taskledger.dev"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">Initial Password *</label>
                <Input
                  required
                  type="password"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">Role *</label>
                <select
                  aria-label="New user role"
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                >
                  <option value="EMPLOYEE">EMPLOYEE</option>
                  <option value="MANAGER">MANAGER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-medium">Designation</label>
                <Input
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Software Engineer"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium">Department</label>
                <select
                  aria-label="Department"
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                >
                  <option value="">None</option>
                  {deptsData?.items.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-medium">Initial Team</label>
                <select
                  aria-label="Initial Team"
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value)}
                >
                  <option value="">None</option>
                  {teamsData?.items.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-medium">Reporting Manager</label>
                <select
                  aria-label="Reporting Manager"
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                  value={reportingManagerId}
                  onChange={(e) => setReportingManagerId(e.target.value)}
                >
                  <option value="">None</option>
                  {managersData?.items.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <Button type="submit" size="sm">
                  Create Account
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by ID, name, email, or designation..."
                className="pl-8"
              />
            </div>
            <select
              aria-label="Filter by role"
              className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Roles</option>
              <option value="ADMIN">ADMIN</option>
              <option value="MANAGER">MANAGER</option>
              <option value="EMPLOYEE">EMPLOYEE</option>
            </select>
            <select
              aria-label="Filter by department"
              className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Departments</option>
              {deptsData?.items.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by status"
              className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <select
              aria-label="Sort users"
              className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="createdAt">Newest</option>
              <option value="name">Name</option>
              <option value="email">Email</option>
              <option value="role">Role</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-medium">Employee</th>
                  <th className="py-2 pr-3 font-medium">Role & Dept</th>
                  <th className="py-2 pr-3 font-medium">Teams</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data?.items.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-foreground">
                        {u.name}
                        {u.employeeCode && (
                          <span className="ml-2 font-mono text-[11px] text-muted-foreground">
                            {u.employeeCode}
                          </span>
                        )}
                      </div>
                      <div className="text-muted-foreground">{u.email}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge variant="outline">{u.role}</Badge>
                      {u.department && (
                        <span className="ml-2 text-muted-foreground">
                          {u.department.name}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {u.teamMemberships.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        u.teamMemberships.map((tm) => (
                          <Badge key={tm.team.id} variant="secondary" className="mr-1">
                            {tm.team.name}
                          </Badge>
                        ))
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge variant={u.isActive ? "default" : "secondary"}>
                        {u.isActive ? "Active" : "Inactive"} (v{u.sessionVersion})
                      </Badge>
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingUser(u)}
                          title="Edit user"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setResetTarget(u)}
                          title="Reset password"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleRevokeSessions(u)}
                          title="Revoke sessions"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </Button>
                        {u.id !== currentUser?.id && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleToggleActive(u)}
                            title={u.isActive ? "Deactivate" : "Activate"}
                          >
                            {u.isActive ? (
                              <UserX className="h-3.5 w-3.5 text-destructive" />
                            ) : (
                              <UserCheck className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!isLoading && data?.items.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-muted-foreground">
                      No users match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {data && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Page {data.page} of {data.totalPages} ({data.total} total)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={data.page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={data.page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Edit {editingUser.email}</h2>
              <Button variant="ghost" size="icon" onClick={() => setEditingUser(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <form onSubmit={handleEditSave} className="space-y-3 text-xs">
              <div>
                <label className="font-medium">Full Name</label>
                <Input
                  value={editingUser.name}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, name: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="font-medium">Designation</label>
                <Input
                  value={editingUser.jobTitle ?? ""}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, jobTitle: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="font-medium">Role</label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                  value={editingUser.role}
                  onChange={(e) =>
                    setEditingUser({ ...editingUser, role: e.target.value as Role })
                  }
                >
                  <option value="EMPLOYEE">EMPLOYEE</option>
                  <option value="MANAGER">MANAGER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
              <Button type="submit" size="sm">
                Save Changes
              </Button>
            </form>
          </div>
        </div>
      )}

      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-lg border border-border bg-card p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                Reset Password: {resetTarget.email}
              </h2>
              <Button variant="ghost" size="icon" onClick={() => setResetTarget(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <form onSubmit={handleResetPassword} className="space-y-3 text-xs">
              <Input
                required
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New temporary password (min 8 chars)"
              />
              <Button type="submit" size="sm">
                Reset & Revoke Sessions
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
