"use client";

import { useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { EmployeeForm, type EmployeeFormValues } from "@/components/features/employees/EmployeeForm";
import { employeeService } from "@/services/employeeService";
import { useAuth } from "@/context/AuthContext";

export default function NewEmployeePage() {
  const { user } = useAuth();
  const [created, setCreated] = useState<{ employeeId: string; fullName: string; temporaryPassword: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  if (user?.role !== "admin") {
    return (
      <div>
        <PageHeader title="Add Employee" description="Create a new employee profile." />
        <Alert variant="warning" title="Access restricted" message="Only administrators can add employees." />
      </div>
    );
  }

  const handleSubmit = async (values: EmployeeFormValues) => {
    const result = await employeeService.create(values);
    setCreated({
      employeeId: result.employee.employeeId,
      fullName: `${result.employee.firstName} ${result.employee.lastName}`.trim(),
      temporaryPassword: result.temporaryPassword,
    });
  };

  const copyTemporaryPassword = async () => {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.temporaryPassword);
      setCopied(true);
      setCopyError(null);
    } catch {
      setCopied(false);
      setCopyError("Could not copy the password. Select and copy it manually.");
    }
  };

  return (
    <div>
      <PageHeader
        title={created ? "Employee created" : "Add Employee"}
        description={created ? "Share the temporary password with the employee." : "Create a new employee profile and system access."}
      />
      {created ? (
        <div className="space-y-6">
          <Alert variant="success" message={`${created.fullName} (${created.employeeId}) was created successfully.`} />
          <Card>
            <CardHeader>
              <CardTitle>Temporary password</CardTitle>
              <p className="mt-1 text-sm text-slate-500">This password is shown only now. Copy it and share it securely with the employee.</p>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <code className="select-all rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-base font-semibold text-slate-900">
                  {created.temporaryPassword}
                </code>
                <Button type="button" variant="outline" onClick={copyTemporaryPassword}>
                  {copied ? "Copied" : "Copy password"}
                </Button>
              </div>
              {copyError && <p role="alert" className="mt-3 text-sm text-rose-700">{copyError}</p>}
              <Link href="/admin/employees" className="mt-6 inline-flex">
                <Button type="button">Back to employees</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      ) : (
        <EmployeeForm onSubmit={handleSubmit} submitLabel="Create employee" />
      )}
    </div>
  );
}
