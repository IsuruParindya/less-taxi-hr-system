"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { PageLoading } from "@/components/ui/Spinner";
import { EmployeeForm, type EmployeeFormValues } from "@/components/features/employees/EmployeeForm";
import { employeeService } from "@/services/employeeService";
import { useAuth } from "@/context/AuthContext";
import type { Employee } from "@/types";
import { fullName } from "@/lib/utils";

export default function EditEmployeePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        const data = await employeeService.getById(params.id);
        if (!mounted) return;
        if (!data) {
          setError("Employee not found.");
        } else {
          setEmployee(data);
        }
      } catch (e) {
        if (!mounted) return;
        setError(e instanceof Error ? e.message : "Failed to load employee.");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [params.id]);

  if (user?.role !== "admin") {
    return (
      <div>
        <PageHeader title="Edit Employee" description="Update employee profile." />
        <Alert variant="warning" title="Access restricted" message="Only administrators can edit employees." />
      </div>
    );
  }

  if (loading) return <PageLoading message="Loading employee..." />;
  if (error || !employee) {
    return (
      <div>
        <PageHeader title="Edit Employee" description="Update employee profile." />
        <Alert variant="error" title="Unable to load employee" message={error || "Employee not found."} />
      </div>
    );
  }

  const handleSubmit = async (values: EmployeeFormValues) => {
    await employeeService.update(employee.id, values);
    router.push("/admin/employees?updated=1");
  };

  return (
    <div>
      <PageHeader
        title={`Edit ${fullName(employee.firstName, employee.lastName)}`}
        description={`Update profile details for ${employee.employeeId}.`}
      />
      <EmployeeForm initial={employee} onSubmit={handleSubmit} submitLabel="Save changes" />
    </div>
  );
}
