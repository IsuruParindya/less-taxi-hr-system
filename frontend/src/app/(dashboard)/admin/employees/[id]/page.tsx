"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Mail, Phone, Building2, Briefcase, CalendarDays, Shield, MapPin, Contact, Pencil } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { employeeService } from "@/services/employeeService";
import type { Employee } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { PageLoading } from "@/components/ui/Spinner";
import { Alert } from "@/components/ui/Alert";
import { formatDate, fullName } from "@/lib/utils";

export default function EmployeeProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== "admin") return;
    let mounted = true;

    async function load() {
      try {
        const result = await employeeService.getById(id);
        if (!mounted) return;
        if (!result) {
          setError("Employee not found.");
        } else {
          setEmployee(result);
        }
      } catch (e) {
        if (!mounted) return;
        setError(e instanceof Error ? e.message : "Failed to load employee.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void load();
    return () => { mounted = false; };
  }, [id, user?.role]);

  if (user?.role !== "admin") {
    return (
      <div>
        <PageHeader title="Employee Profile" description="View employee details." />
        <Alert variant="warning" title="Access restricted" message="Only administrators can view employee profiles." />
      </div>
    );
  }

  if (loading) return <PageLoading message="Loading employee..." />;
  if (error || !employee) {
    return (
      <div>
        <PageHeader title="Employee Profile" description="View employee details." />
        <Alert variant="error" title="Unable to load employee" message={error || "Employee not found."} />
      </div>
    );
  }

  const name = fullName(employee.firstName, employee.lastName);

  return (
    <div>
      <PageHeader
        title="Employee Profile"
        description={`${name} · ${employee.employeeId}`}
        action={
          <Link href={`/admin/employees/${employee.id}/edit`}>
            <Button variant="outline"><Pencil className="h-4 w-4" /> Edit employee</Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardContent className="p-6">
            <div className="flex flex-col items-center text-center">
              <Avatar firstName={employee.firstName} lastName={employee.lastName} color={employee.avatarColor} size="lg" className="h-20 w-20 text-2xl" />
              <h2 className="mt-4 text-xl font-semibold text-slate-900">{name}</h2>
              <p className="mt-1 text-sm text-slate-500">{employee.position}</p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <Badge variant={employee.role === "admin" ? "info" : "default"} className="capitalize">{employee.role}</Badge>
                <Badge variant={employee.status === "active" ? "success" : "muted"} className="capitalize">{employee.status}</Badge>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-200 pt-5">
              <InfoLine icon={<Mail className="h-4 w-4" />} label="Email" value={employee.email} />
              <InfoLine icon={<Phone className="h-4 w-4" />} label="Phone" value={employee.phone} />
              <InfoLine icon={<Building2 className="h-4 w-4" />} label="Department" value={employee.department} />
              <InfoLine icon={<Briefcase className="h-4 w-4" />} label="Employee ID" value={employee.employeeId} />
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Employment Details</CardTitle>
            <p className="mt-1 text-sm text-slate-500">Employee information managed by HR.</p>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
              <Detail label="Full name" value={name} icon={<Contact className="h-4 w-4" />} />
              <Detail label="Employee ID" value={employee.employeeId} icon={<Briefcase className="h-4 w-4" />} />
              <Detail label="Email address" value={employee.email} icon={<Mail className="h-4 w-4" />} />
              <Detail label="Phone number" value={employee.phone} icon={<Phone className="h-4 w-4" />} />
              <Detail label="Department" value={employee.department} icon={<Building2 className="h-4 w-4" />} />
              <Detail label="Position" value={employee.position} icon={<Briefcase className="h-4 w-4" />} />
              <Detail label="Role" value={employee.role.charAt(0).toUpperCase() + employee.role.slice(1)} icon={<Shield className="h-4 w-4" />} />
              <Detail label="Join date" value={formatDate(employee.joinDate)} icon={<CalendarDays className="h-4 w-4" />} />
              <Detail label="Address" value={employee.address || "—"} icon={<MapPin className="h-4 w-4" />} />
              <Detail label="Emergency contact" value={employee.emergencyContact || "—"} icon={<Phone className="h-4 w-4" />} />
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function InfoLine({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-slate-400">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="truncate text-sm text-slate-800">{value}</p>
      </div>
    </div>
  );
}

function Detail({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/50 p-4">
      <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
        <span className="text-slate-400">{icon}</span>
        {label}
      </dt>
      <dd className="mt-2 break-words text-sm font-medium text-slate-900">{value}</dd>
    </div>
  );
}
