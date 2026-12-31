"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import type { Employee } from "@/types";
import { DEPARTMENTS, POSITIONS } from "@/types";
import { fullName as makeFullName } from "@/lib/utils";

export interface EmployeeFormValues {
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  tempPassword: string;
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
  const isCreate = !initial?.id;
  const [values, setValues] = useState<EmployeeFormValues>({
    employeeId: initial?.employeeId || "",
    fullName: makeFullName(initial?.firstName || "", initial?.lastName || ""),
    email: initial?.email || "",
    phone: initial?.phone || "",
    department: initial?.department || "",
    designation: initial?.position || "",
    tempPassword: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof EmployeeFormValues, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (field: keyof EmployeeFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof EmployeeFormValues, string>> = {};
    if (isCreate && !values.employeeId.trim()) next.employeeId = "Employee ID is required.";
    if (!values.fullName.trim()) next.fullName = "Full name is required.";
    if (!values.email.trim()) next.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) next.email = "Enter a valid email address.";
    if (!values.phone.trim()) next.phone = "Phone number is required.";
    if (!values.department) next.department = "Department is required.";
    if (!values.designation) next.designation = "Position is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;
    setLoading(true);
    try {
      await onSubmit({
        ...values,
        employeeId: values.employeeId.trim(),
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
      });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Something went wrong. Please try again.");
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
            {isCreate && (
              <Input
                label="Employee ID *"
                name="employeeId"
                value={values.employeeId}
                onChange={(event) => set("employeeId", event.target.value)}
                error={errors.employeeId}
                placeholder="e.g. LT-1001"
              />
            )}
            <Input
              label="Full name *"
              name="fullName"
              value={values.fullName}
              onChange={(event) => set("fullName", event.target.value)}
              error={errors.fullName}
              placeholder="e.g. Sarah Johnson"
            />
            <Input
              label="Email address *"
              name="email"
              type="email"
              value={values.email}
              onChange={(event) => set("email", event.target.value)}
              error={errors.email}
              placeholder="name@lesstaxi.com"
            />
            <Input
              label="Phone number *"
              name="phone"
              value={values.phone}
              onChange={(event) => set("phone", event.target.value)}
              error={errors.phone}
              placeholder="+1 (555) 000-0000"
            />
            {isCreate && (
              <Input
                label="Temporary password (optional)"
                name="tempPassword"
                type="password"
                autoComplete="new-password"
                value={values.tempPassword}
                onChange={(event) => set("tempPassword", event.target.value)}
              />
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Employment Details</CardTitle>
          <p className="mt-1 text-sm text-slate-500">Department and position details.</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Select
              label="Department *"
              name="department"
              value={values.department}
              onChange={(event) => set("department", event.target.value)}
              error={errors.department}
              placeholder="Select department"
              options={DEPARTMENTS.map((department) => ({ value: department, label: department }))}
            />
            <Select
              label="Position *"
              name="designation"
              value={values.designation}
              onChange={(event) => set("designation", event.target.value)}
              error={errors.designation}
              placeholder="Select position"
              options={POSITIONS.map((position) => ({ value: position, label: position }))}
            />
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
