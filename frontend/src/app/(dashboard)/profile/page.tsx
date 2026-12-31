"use client";

import { useEffect, useState } from "react";
import { Mail, Phone, Building2, Briefcase, CalendarDays, Shield, MapPin, Contact } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { employeeService } from "@/services/employeeService";
import type { Employee } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { PageLoading } from "@/components/ui/Spinner";
import { Alert } from "@/components/ui/Alert";
import { formatDate, fullName } from "@/lib/utils";

export default function ProfilePage() {
  const { user } = useAuth();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!user) return;
      try {
        setLoading(true);
        const emp = await employeeService.getById(user.id);
        if (!mounted) return;
        setEmployee(emp);
      } catch (e) {
        if (!mounted) return;
        setError(e instanceof Error ? e.message : "Failed to load profile.");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [user]);

  if (loading) return <PageLoading message="Loading profile..." />;
  if (error) return <Alert variant="error" title="Could not load profile" message={error} />;
  if (!user) return null;

  // Fallback to auth user data if employee record not found (shouldn't happen in mock)
  const display = {
    name: employee ? fullName(employee.firstName, employee.lastName) : user.name,
    firstName: employee?.firstName || user.name.split(" ")[0] || "U",
    lastName: employee?.lastName || user.name.split(" ").slice(1).join(" ") || "U",
    email: employee?.email || user.email,
    phone: employee?.phone || "—",
    department: employee?.department || user.department,
    position: employee?.position || user.position,
    role: employee?.role || user.role,
    status: employee?.status || "active",
    employeeId: employee?.employeeId || user.employeeId,
    joinDate: employee?.joinDate || "",
    address: employee?.address || "—",
    emergencyContact: employee?.emergencyContact || "—",
    avatarColor: employee?.avatarColor || user.avatarColor || "#0f766e",
  };

  return (
    <div>
      <PageHeader title="My Profile" description="Your personal and employment information." />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardContent className="p-6">
            <div className="flex flex-col items-center text-center">
              <Avatar firstName={display.firstName} lastName={display.lastName} color={display.avatarColor} size="lg" className="h-20 w-20 text-2xl" />
              <h2 className="mt-4 text-xl font-semibold text-slate-900">{display.name}</h2>
              <p className="mt-1 text-sm text-slate-500">{display.position}</p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <Badge variant={display.role === "admin" ? "info" : "default"} className="capitalize">{display.role}</Badge>
                <Badge variant={display.status === "active" ? "success" : "muted"} className="capitalize">{display.status}</Badge>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-200 pt-5">
              <InfoLine icon={<Mail className="h-4 w-4" />} label="Email" value={display.email} />
              <InfoLine icon={<Phone className="h-4 w-4" />} label="Phone" value={display.phone} />
              <InfoLine icon={<Building2 className="h-4 w-4" />} label="Department" value={display.department} />
              <InfoLine icon={<Briefcase className="h-4 w-4" />} label="Employee ID" value={display.employeeId} />
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Employment Details</CardTitle>
            <p className="mt-1 text-sm text-slate-500">Information managed by the HR team.</p>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
              <Detail label="Full name" value={display.name} icon={<Contact className="h-4 w-4" />} />
              <Detail label="Employee ID" value={display.employeeId} icon={<Briefcase className="h-4 w-4" />} />
              <Detail label="Email address" value={display.email} icon={<Mail className="h-4 w-4" />} />
              <Detail label="Phone number" value={display.phone} icon={<Phone className="h-4 w-4" />} />
              <Detail label="Department" value={display.department} icon={<Building2 className="h-4 w-4" />} />
              <Detail label="Position" value={display.position} icon={<Briefcase className="h-4 w-4" />} />
              <Detail label="Role" value={display.role.charAt(0).toUpperCase() + display.role.slice(1)} icon={<Shield className="h-4 w-4" />} />
              <Detail label="Join date" value={display.joinDate ? formatDate(display.joinDate) : "—"} icon={<CalendarDays className="h-4 w-4" />} />
              <Detail label="Address" value={display.address} icon={<MapPin className="h-4 w-4" />} />
              <Detail label="Emergency contact" value={display.emergencyContact} icon={<Phone className="h-4 w-4" />} />
            </dl>

            <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <p className="font-medium">Need to update your details?</p>
              <p className="mt-1">Profile information is managed by HR administrators. Contact your administrator if any details need to be corrected.</p>
            </div>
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
      <dd className="mt-2 text-sm font-medium text-slate-900 break-words">{value}</dd>
    </div>
  );
}
