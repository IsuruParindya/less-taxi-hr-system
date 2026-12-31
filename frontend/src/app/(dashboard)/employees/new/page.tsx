"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { EmployeeForm, type EmployeeFormValues } from "@/components/features/employees/EmployeeForm";
import { employeeService } from "@/services/employeeService";
import { useAuth } from "@/context/AuthContext";

export default function NewEmployeePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [notice, setNotice] = useState<string | null>(null);

  if (user?.role !== "admin") {
    return (
      <div>
        <PageHeader title="Add Employee" description="Create a new employee profile." />
        <Alert variant="warning" title="Access restricted" message="Only administrators can add employees." />
      </div>
    );
  }

  const handleSubmit = async (values: EmployeeFormValues) => {
    await employeeService.create(values);
    setNotice("Employee created successfully.");
    // brief pause then redirect so user sees context; but we redirect immediately for speed
    router.push("/employees?created=1");
  };

  return (
    <div>
      <PageHeader title="Add Employee" description="Create a new employee profile and system access role." />
      {notice && <Alert variant="success" message={notice} className="mb-4" />}
      <EmployeeForm onSubmit={handleSubmit} submitLabel="Create employee" />
    </div>
  );
}
