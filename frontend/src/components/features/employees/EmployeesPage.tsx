"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { Plus, Search, Pencil, UserX, UserCheck, Filter, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { employeeService } from "@/services/employeeService";
import type { Employee, EmployeeStatus, Role } from "@/types";
import { DEPARTMENTS } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/Table";
import { PageLoading } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { Alert } from "@/components/ui/Alert";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { fullName } from "@/lib/utils";

export function EmployeesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState<"all" | EmployeeStatus>("all");
  const [role, setRole] = useState<"all" | Role>("all");

  const [confirm, setConfirm] = useState<{ employee: Employee; action: "deactivate" | "activate" } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  // Ignore stale API responses when the user types quickly
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current;
    try {
      setLoading(true);
      setError(null);
      const query = search.trim();
      const data = await employeeService.list(query ? { search: query } : undefined);
      // Only update state if this is still the latest request
      if (currentRequest === requestId.current) setEmployees(data);
    } catch (e) {
      if (currentRequest === requestId.current) {
        setError(e instanceof Error ? e.message : "Failed to load employees.");
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [search]);

  // Debounce search requests by 250ms to avoid spamming the API
  useEffect(() => {
    const timeout = window.setTimeout(() => void load(), search.trim() ? 250 : 0);
    return () => {
      window.clearTimeout(timeout);
      requestId.current += 1;
    };
  }, [load, search]);

  // Apply department, status, and role filters client-side
  const filtered = useMemo(() => {
    return employees.filter((e) => {
      const matchesDept = department === "all" || e.department === department;
      const matchesStatus = status === "all" || e.status === status;
      const matchesRole = role === "all" || e.role === role;
      return matchesDept && matchesStatus && matchesRole;
    });
  }, [employees, department, status, role]);

  // Toggle active/inactive instead of deleting so attendance history is preserved
  const handleStatusToggle = async () => {
    if (!confirm) return;
    setActionLoading(true);
    try {
      const newStatus = confirm.action === "deactivate" ? "inactive" : "active";
      await employeeService.setStatus(confirm.employee.id, newStatus);
      setNotice({ type: "success", message: `${fullName(confirm.employee.firstName, confirm.employee.lastName)} has been ${newStatus === "active" ? "activated" : "deactivated"}.` });
      setConfirm(null);
      await load();
    } catch (e) {
      setNotice({ type: "error", message: e instanceof Error ? e.message : "Action failed." });
    } finally {
      setActionLoading(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setDepartment("all");
    setStatus("all");
    setRole("all");
  };

  const hasFilters = search || department !== "all" || status !== "all" || role !== "all";

  if (!isAdmin) {
    return (
      <div>
        <PageHeader title="Employees" description="Employee management is available to administrators only." />
        <Alert variant="warning" title="Access restricted" message="You don't have permission to manage employees. Contact an administrator if you need access." />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Employees"
        description="Manage employee profiles, roles, and account status."
        action={
          <Link href="/admin/employees/new">
            <Button><Plus className="h-4 w-4" /> Add employee</Button>
          </Link>
        }
      />

      {notice && <Alert variant={notice.type} message={notice.message} className="mb-4" onClose={() => setNotice(null)} />}

      {/* Search & filter controls */}
      <Card className="mb-6">
        <div className="border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <Filter className="h-4 w-4 text-slate-500" />
            Search & filters
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 xl:grid-cols-5">
          <div className="xl:col-span-2">
            <Input
              label="Search"
              placeholder="Search by name, email, ID, department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            label="Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            options={[{ value: "all", label: "All departments" }, ...DEPARTMENTS.map((d) => ({ value: d, label: d }))]}
          />
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as "all" | EmployeeStatus)}
            options={[
              { value: "all", label: "All statuses" },
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ]}
          />
          <Select
            label="Role"
            value={role}
            onChange={(e) => setRole(e.target.value as "all" | Role)}
            options={[
              { value: "all", label: "All roles" },
              { value: "admin", label: "Admin" },
              { value: "employee", label: "Employee" },
            ]}
          />
        </div>
        {hasFilters && (
          <div className="flex items-center justify-between gap-4 border-t border-slate-200 px-5 py-3">
            <p className="text-sm text-slate-500">Showing {filtered.length} of {employees.length} employees</p>
            <button onClick={clearFilters} className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
              <X className="h-4 w-4" /> Clear filters
            </button>
          </div>
        )}
      </Card>

      {loading ? (
        <PageLoading message="Loading employees..." />
      ) : error ? (
        <Alert variant="error" title="Failed to load employees" message={error} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title={employees.length === 0 && !search.trim() ? "No employees yet" : "No employees match your filters"}
          description={employees.length === 0 && !search.trim() ? "Add your first employee to get started." : "Try adjusting your search or filter criteria."}
          action={employees.length === 0 && !search.trim() ? <Link href="/admin/employees/new"><Button><Plus className="h-4 w-4" /> Add employee</Button></Link> : <Button variant="outline" onClick={clearFilters}>Clear filters</Button>}
        />
      ) : (
        <Card>
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Employee directory</h3>
              <p className="mt-1 text-sm text-slate-500">{filtered.length} employee{filtered.length === 1 ? "" : "s"}</p>
            </div>
          </div>
          <Table>
            <THead>
              <TR>
                <TH>Employee</TH>
                <TH>ID</TH>
                <TH>Department</TH>
                <TH>Position</TH>
                <TH>Role</TH>
                <TH>Status</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {filtered.map((emp) => (
                <TR key={emp.id}>
                  <TD>
                    <div className="flex items-center gap-3">
                      <Avatar firstName={emp.firstName} lastName={emp.lastName} color={emp.avatarColor} size="sm" />
                      <div>
                        <Link href={`/admin/employees/${emp.id}`} className="font-medium text-slate-900 hover:text-teal-700">
                          {fullName(emp.firstName, emp.lastName)}
                        </Link>
                        <p className="text-xs text-slate-500">{emp.email}</p>
                      </div>
                    </div>
                  </TD>
                  <TD className="text-slate-600">{emp.employeeId}</TD>
                  <TD className="text-slate-600">{emp.department}</TD>
                  <TD className="text-slate-600">{emp.position}</TD>
                  <TD><Badge variant={emp.role === "admin" ? "info" : "default"} className="capitalize">{emp.role}</Badge></TD>
                  <TD><Badge variant={emp.status === "active" ? "success" : "muted"} className="capitalize">{emp.status}</Badge></TD>
                  <TD>
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/admin/employees/${emp.id}/edit`}>
                        <Button variant="outline" size="sm" aria-label={`Edit ${emp.firstName}`}>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Button>
                      </Link>
                      {emp.status === "active" ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => setConfirm({ employee: emp, action: "deactivate" })}
                          aria-label={`Deactivate ${emp.firstName}`}
                        >
                          <UserX className="h-3.5 w-3.5" /> Deactivate
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-emerald-700 hover:bg-emerald-50"
                          onClick={() => setConfirm({ employee: emp, action: "activate" })}
                          aria-label={`Activate ${emp.firstName}`}
                        >
                          <UserCheck className="h-3.5 w-3.5" /> Activate
                        </Button>
                      )}
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      )}

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={handleStatusToggle}
        loading={actionLoading}
        title={confirm?.action === "deactivate" ? "Deactivate employee" : "Activate employee"}
        message={
          confirm
            ? confirm.action === "deactivate"
              ? `Are you sure you want to deactivate ${fullName(confirm.employee.firstName, confirm.employee.lastName)}? They will be marked as inactive but their records will be preserved.`
              : `Reactivate ${fullName(confirm.employee.firstName, confirm.employee.lastName)}? They will be marked as active again.`
            : ""
        }
        confirmLabel={confirm?.action === "deactivate" ? "Deactivate" : "Activate"}
        confirmVariant={confirm?.action === "deactivate" ? "danger" : "primary"}
      />
    </div>
  );
}