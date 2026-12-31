"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import type { Employee, Role, EmployeeStatus } from "@/types";
import { DEPARTMENTS, POSITIONS } from "@/types";

export interface EmployeeFormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  role: Role;
  status: EmployeeStatus;
  joinDate: string;
  address: string;
  emergencyContact: string;
}

export function EmployeeForm({
  initial,
  onSubmit,
  submitLabel,
}: {
  initial?: Partial<Employee>;
  onSubmit: (values: EmployeeFormValues) => Promise<void>;
  submitLabel: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState<EmployeeFormValues>({
    firstName: initial?.firstName || "",
    lastName: initial?.lastName || "",
    email: initial?.email || "",
    phone: initial?.phone || "",
    department: initial?.department || "",
    position: initial?.position || "",
    role: initial?.role || "employee",
    status: initial?.status || "active",
    joinDate: initial?.joinDate || new Date().toISOString().slice(0, 10),
    address: initial?.address || "",
    emergencyContact: initial?.emergencyContact || "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof EmployeeFormValues, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (field: keyof EmployeeFormValues, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof EmployeeFormValues, string>> = {};
    if (!values.firstName.trim()) next.firstName = "First name is required.";
    if (!values.lastName.trim()) next.lastName = "Last name is required.";
    if (!values.email.trim()) next.email = "Email is required.";
    else if (!/^[^s@]+@[^s@]+.[^s@]+$/.test(values.email)) next.email = "Enter a valid email address.";
    if (!values.phone.trim()) next.phone = "Phone number is required.";
    if (!values.department) next.department = "Department is required.";
    if (!values.position) next.position = "Position is required.";
    if (!values.joinDate) next.joinDate = "Join date is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;
    setLoading(true);
    try {
      await onSubmit({ ...values, email: values.email.trim().toLowerCase() });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formError && <Alert variant="error" message={formError} onClose={() => setFormError(null)} />}

      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <p className="mt-1 text-sm text-slate-500">Basic details about the employee.</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input label="First name *" name="firstName" value={values.firstName} onChange={(e) => set("firstName", e.target.value)} error={errors.firstName} placeholder="e.g. Sarah" />
            <Input label="Last name *" name="lastName" value={values.lastName} onChange={(e) => set("lastName", e.target.value)} error={errors.lastName} placeholder="e.g. Johnson" />
            <Input label="Email address *" name="email" type="email" value={values.email} onChange={(e) => set("email", e.target.value)} error={errors.email} placeholder="name@lesstaxi.com" />
            <Input label="Phone number *" name="phone" value={values.phone} onChange={(e) => set("phone", e.target.value)} error={errors.phone} placeholder="+1 (555) 000-0000" />
            <Input label="Address" name="address" value={values.address} onChange={(e) => set("address", e.target.value)} placeholder="Street, city, state" />
            <Input label="Emergency contact" name="emergencyContact" value={values.emergencyContact} onChange={(e) => set("emergencyContact", e.target.value)} placeholder="Name / phone" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Employment Details</CardTitle>
          <p className="mt-1 text-sm text-slate-500">Role, department, and employment status.</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Select
              label="Department *"
              name="department"
              value={values.department}
              onChange={(e) => set("department", e.target.value)}
              error={errors.department}
              placeholder="Select department"
              options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
            />
            <Select
              label="Position *"
              name="position"
              value={values.position}
              onChange={(e) => set("position", e.target.value)}
              error={errors.position}
              placeholder="Select position"
              options={POSITIONS.map((p) => ({ value: p, label: p }))}
            />
            <Select
              label="System role *"
              name="role"
              value={values.role}
              onChange={(e) => set("role", e.target.value as Role)}
              options={[
                { value: "employee", label: "Employee" },
                { value: "admin", label: "Administrator" },
              ]}
            />
            <Select
              label="Status *"
              name="status"
              value={values.status}
              onChange={(e) => set("status", e.target.value as EmployeeStatus)}
              options={[
                { value: "active", label: "Active" },
                { value: "inactive", label: "Inactive" },
              ]}
            />
            <Input label="Join date *" name="joinDate" type="date" value={values.joinDate} onChange={(e) => set("joinDate", e.target.value)} error={errors.joinDate} />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={() => router.push("/admin/employees")} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
