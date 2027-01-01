"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart3, Calendar, Clock, Download, TrendingUp, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "@/context/AuthContext";
import { attendanceService } from "@/services/attendanceService";
import { employeeService } from "@/services/employeeService";
import type { Employee, MonthlyAttendanceReport } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { PageLoading } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import { formatDate, formatMinutes, formatTime, fullName } from "@/lib/utils";

const MONTHS = [
  { value: "1", label: "January" }, { value: "2", label: "February" }, { value: "3", label: "March" },
  { value: "4", label: "April" }, { value: "5", label: "May" }, { value: "6", label: "June" },
  { value: "7", label: "July" }, { value: "8", label: "August" }, { value: "9", label: "September" },
  { value: "10", label: "October" }, { value: "11", label: "November" }, { value: "12", label: "December" },
];

export function ReportsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [employeesLoading, setEmployeesLoading] = useState(true);
  const [employeesError, setEmployeesError] = useState<string | null>(null);
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [report, setReport] = useState<MonthlyAttendanceReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Add years to the dropdown options
  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return [currentYear + 1, currentYear, currentYear - 1, currentYear - 2].map((value) => ({
      value: String(value),
      label: String(value),
    }));
  }, []);

  // Load employee list for the dropdown (admin only)
  useEffect(() => {
    // Guard against setting state after the component unmounts
    let mounted = true;
    if (!isAdmin) return;

    const timeout = window.setTimeout(() => {
      setEmployeesLoading(true);
      setEmployeesError(null);
      employeeService
        .list()
        .then((data) => {
          if (!mounted) return;
          setEmployees(data);
          setEmployeeId((current) => (data.some((employee) => employee.id === current) ? current : data[0]?.id || ""));
        })
        .catch((error) => {
          if (mounted) setEmployeesError(error instanceof Error ? error.message : "Failed to load employees.");
        })
        .finally(() => {
          if (mounted) setEmployeesLoading(false);
        });
    }, 0);

    return () => {
      mounted = false;
      window.clearTimeout(timeout);
    };
  }, [isAdmin]);

  // Format as YYYY-MM to match the backend API query parameter
  const requestedMonth = `${year}-${month.padStart(2, "0")}`;

  useEffect(() => {
    let mounted = true;
    if (!employeeId) {
      return () => {
        mounted = false;
      };
    }

    const timeout = window.setTimeout(() => {
      setReportLoading(true);
      setReportError(null);
      setReport(null);
      attendanceService
        .getMonthlyReport(employeeId, requestedMonth)
        .then((data) => {
          if (mounted) setReport(data);
        })
        .catch((error) => {
          if (mounted) setReportError(error instanceof Error ? error.message : "Failed to load report.");
        })
        .finally(() => {
          if (mounted) setReportLoading(false);
        });
    }, 0);

    return () => {
      mounted = false;
      window.clearTimeout(timeout);
    };
  }, [employeeId, requestedMonth]);

  const selectedEmployee = employees.find((employee) => employee.id === employeeId);
  const dailyReport = report?.dailyReport ?? [];
  const hasAttendance = dailyReport.some((day) => day.sessions.length > 0 || day.totalHours > 0);
  const totalDays = dailyReport.filter((day) => day.sessions.length > 0 || day.totalHours > 0).length;
  const totalSessions = dailyReport.reduce((total, day) => total + day.sessions.length, 0);
  const totalHours = report?.totalMonthlyHours ?? 0;
  const totalMinutes = Math.round(totalHours * 60);
  const averageHoursPerDay = totalDays > 0 ? totalHours / totalDays : 0;

  // Exclude days with 0 hours so the bar chart only shows worked days
  const chartData = dailyReport
    .filter((day) => day.totalHours > 0)
    .map((day) => ({
      day: Number(day.date.slice(-2)),
      hours: day.totalHours,
      date: formatDate(day.date),
    }));

  // Escape double quotes and trigger a browser download of the monthly CSV
  const handleExport = () => {
    if (!report || !selectedEmployee) return;
    const header = ["Employee", "Employee ID", "Department", "Date", "Sessions", "Total Hours"];
    const lines = report.dailyReport.map((day) => [
      fullName(selectedEmployee.firstName, selectedEmployee.lastName),
      selectedEmployee.employeeId,
      selectedEmployee.department,
      day.date,
      day.sessions.length,
      day.totalHours,
    ]);
    const csv = [header, ...lines]
      .map((line) => line.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `lesstaxi-attendance-${selectedEmployee.employeeId}-${requestedMonth}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const monthLabel = MONTHS.find((item) => item.value === month)?.label || month;

  if (!user) return null;
  if (!isAdmin) {
    return (
      <div>
        <PageHeader title="Monthly Reports" description="Review monthly attendance totals and working hours." />
        <Alert variant="warning" title="Access restricted" message="Only administrators can view attendance reports." />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Monthly Reports"
        description="Review monthly attendance totals and working hours by employee."
        action={
          <Button variant="outline" onClick={handleExport} disabled={!report || !hasAttendance}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <Card className="mb-6">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-800">Report period</p>
            <p className="mt-1 text-sm text-slate-500">Select an employee, month, and year for the attendance summary.</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-end">
            <div className="w-full sm:w-64">
              <Select
                label="Employee"
                value={employeeId}
                onChange={(event) => setEmployeeId(event.target.value)}
                placeholder={employees.length ? "Select employee" : "No employees available"}
                disabled={employeesLoading || employees.length === 0}
                options={employees.map((employee) => ({
                  value: employee.id,
                  label: `${fullName(employee.firstName, employee.lastName)} (${employee.employeeId})`,
                }))}
              />
            </div>
            <div className="w-full sm:w-40">
              <Select label="Month" value={month} onChange={(event) => setMonth(event.target.value)} options={MONTHS} />
            </div>
            <div className="w-full sm:w-28">
              <Select label="Year" value={year} onChange={(event) => setYear(event.target.value)} options={years} />
            </div>
          </div>
        </div>
      </Card>

      {employeesError && <Alert variant="error" title="Failed to load employees" message={employeesError} className="mb-6" />}
      {reportError && <Alert variant="error" title="Failed to load report" message={reportError} className="mb-6" />}

      {employeesLoading ? (
        <PageLoading message="Loading employees..." />
      ) : employeesError ? null : employees.length === 0 ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title="No employees yet" description="Add employees before generating an attendance report." />
      ) : !employeeId ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title="Select an employee" description="Choose an employee to view their monthly attendance." />
      ) : reportLoading ? (
        <PageLoading message="Generating report..." />
      ) : report ? (
        <>
          {/* Summary stat cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Days Worked" value={totalDays} icon={<Calendar className="h-5 w-5" />} hint={`In ${monthLabel} ${year}`} tone="blue" />
            <StatCard label="Total Hours" value={Number(totalHours.toFixed(2))} icon={<Clock className="h-5 w-5" />} hint={formatMinutes(totalMinutes)} tone="amber" />
            <StatCard label="Total Sessions" value={totalSessions} icon={<TrendingUp className="h-5 w-5" />} hint="Clock-in sessions recorded" tone="slate" />
            <StatCard label="Daily Average" value={Number(averageHoursPerDay.toFixed(2))} icon={<Users className="h-5 w-5" />} hint="Hours per day worked" tone="teal" />
          </div>

          {/* Daily hours bar chart + period summary */}
          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>Daily Hours</CardTitle>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedEmployee ? fullName(selectedEmployee.firstName, selectedEmployee.lastName) : "Employee"} · {monthLabel} {year}
                </p>
              </CardHeader>
              <CardContent>
                {chartData.length === 0 ? (
                  <EmptyState icon={<BarChart3 className="h-5 w-5" />} title="No attendance data" description="There are no recorded hours for the selected period." />
                ) : (
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                        <Tooltip
                          cursor={{ fill: "#f1f5f9" }}
                          contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }}
                          formatter={(value) => [`${value ?? 0} hrs`, "Total hours"]}
                          labelFormatter={(_, payload) => payload?.[0]?.payload?.date || ""}
                        />
                        <Bar dataKey="hours" radius={[6, 6, 0, 0]} maxBarSize={56}>
                          {chartData.map((_, index) => (
                            <Cell key={index} fill={index % 2 === 0 ? "#0f766e" : "#14b8a6"} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Period Summary</CardTitle>
                <p className="mt-1 text-sm text-slate-500">{monthLabel} {year}</p>
              </CardHeader>
              <CardContent>
                <dl className="space-y-4">
                  <SummaryRow label="Employee" value={selectedEmployee ? fullName(selectedEmployee.firstName, selectedEmployee.lastName) : "—"} />
                  <SummaryRow label="Department" value={selectedEmployee?.department || "—"} />
                  <SummaryRow label="Days worked" value={String(totalDays)} />
                  <SummaryRow label="Total sessions" value={String(totalSessions)} />
                  <SummaryRow label="Total tracked time" value={formatMinutes(totalMinutes)} />
                  <SummaryRow label="Total hours" value={`${totalHours.toFixed(2)} hrs`} />
                </dl>
                <div className="mt-6 rounded-lg bg-teal-50 p-4 text-sm text-teal-900">
                  <p className="font-medium">Report note</p>
                  <p className="mt-1 text-teal-800/80">This report reflects attendance records from the live system.</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Employee Monthly Breakdown</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Daily attendance sessions for {monthLabel} {year}.</p>
            </CardHeader>
            <CardContent className="p-0">
              {!hasAttendance ? (
                <div className="p-6">
                  <EmptyState icon={<BarChart3 className="h-5 w-5" />} title="No attendance records for this month" description="No daily sessions are available for this reporting period." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Date</th>
                        <th className="px-5 py-3 font-semibold">Sessions</th>
                        <th className="px-5 py-3 font-semibold">Check in / out</th>
                        <th className="px-5 py-3 font-semibold">Total hours</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dailyReport.map((day) => (
                        <tr key={day.date} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">{formatDate(day.date)}</td>
                          <td className="px-5 py-3 text-slate-700">{day.sessions.length}</td>
                          <td className="px-5 py-3 text-slate-700">
                            <div className="space-y-1">
                              {day.sessions.map((session) => (
                                <p key={session.id} className="whitespace-nowrap">
                                  {formatTime(session.checkIn)} – {session.checkOut ? formatTime(session.checkOut) : "In progress"}
                                </p>
                              ))}
                              {day.sessions.length === 0 && "—"}
                            </div>
                          </td>
                          <td className="px-5 py-3 font-medium text-slate-900">{day.totalHours.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-slate-200 bg-slate-50">
                      <tr>
                        <td className="px-5 py-3 font-semibold text-slate-900">Totals</td>
                        <td className="px-5 py-3 font-semibold text-slate-900">{totalSessions}</td>
                        <td className="px-5 py-3 text-slate-500">—</td>
                        <td className="px-5 py-3 font-semibold text-slate-900">{totalHours.toFixed(2)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="text-sm font-medium text-slate-900">{value}</dd>
    </div>
  );
}