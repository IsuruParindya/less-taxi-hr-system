"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart3, Download, Calendar, Clock, Users, TrendingUp } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { attendanceService } from "@/services/attendanceService";
import type { MonthlyReportRow } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { PageLoading } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import { formatMinutes } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";

const MONTHS = [
  { value: "1", label: "January" }, { value: "2", label: "February" }, { value: "3", label: "March" },
  { value: "4", label: "April" }, { value: "5", label: "May" }, { value: "6", label: "June" },
  { value: "7", label: "July" }, { value: "8", label: "August" }, { value: "9", label: "September" },
  { value: "10", label: "October" }, { value: "11", label: "November" }, { value: "12", label: "December" },
];

export function ReportsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [rows, setRows] = useState<MonthlyReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const years = useMemo(() => {
    const y = new Date().getFullYear();
    return [y, y - 1, y - 2].map((v) => ({ value: String(v), label: String(v) }));
  }, []);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        const report = await attendanceService.getMonthlyReport(Number(year), Number(month));
        if (!mounted) return;
        setRows(report);
      } catch (e) {
        if (!mounted) return;
        setError(e instanceof Error ? e.message : "Failed to load report.");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void run();
    return () => { mounted = false; };
  }, [month, year]);

  const visibleRows = useMemo(() => {
    if (isAdmin) return rows;
    // employee sees only their own row
    return rows.filter((r) => r.employeeId === user?.id);
  }, [rows, isAdmin, user]);

  const totals = useMemo(() => {
    const totalMinutes = visibleRows.reduce((s, r) => s + r.totalMinutes, 0);
    const totalDays = visibleRows.reduce((s, r) => s + r.totalDays, 0);
    const totalSessions = visibleRows.reduce((s, r) => s + r.sessionsCount, 0);
    const activeWithAttendance = visibleRows.filter((r) => r.totalDays > 0).length;
    return { totalMinutes, totalDays, totalSessions, activeWithAttendance };
  }, [visibleRows]);

  const chartData = useMemo(() => {
    return visibleRows
      .filter((r) => r.totalHours > 0)
      .slice(0, 8)
      .map((r) => ({
        name: r.employeeName.split(" ")[0],
        hours: r.totalHours,
        fullName: r.employeeName,
      }));
  }, [visibleRows]);

  const handleExport = () => {
    const header = ["Employee", "Department", "Days Worked", "Sessions", "Total Minutes", "Total Hours", "Avg Hours/Day"];
    const lines = visibleRows.map((r) => [
      r.employeeName,
      r.department,
      r.totalDays,
      r.sessionsCount,
      r.totalMinutes,
      r.totalHours,
      r.averageHoursPerDay,
    ]);
    const csv = [header, ...lines].map((line) => line.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lesstaxi-attendance-report-${year}-${month.padStart(2, "0")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const monthLabel = MONTHS.find((m) => m.value === month)?.label || month;

  if (!isAdmin && !user) return null;

  return (
    <div>
      <PageHeader
        title="Monthly Reports"
        description={isAdmin ? "Review monthly attendance totals and working hours by employee." : "View your monthly attendance summary."}
        action={
          <Button variant="outline" onClick={handleExport} disabled={visibleRows.length === 0}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <Card className="mb-6">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-800">Report period</p>
            <p className="mt-1 text-sm text-slate-500">Select a month and year to generate the attendance summary.</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <div className="w-full sm:w-44">
              <Select label="Month" value={month} onChange={(e) => setMonth(e.target.value)} options={MONTHS} />
            </div>
            <div className="w-full sm:w-32">
              <Select label="Year" value={year} onChange={(e) => setYear(e.target.value)} options={years} />
            </div>
          </div>
        </div>
      </Card>

      {error && <Alert variant="error" title="Failed to load report" message={error} className="mb-6" />}

      {loading ? (
        <PageLoading message="Generating report..." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Employees Reported" value={visibleRows.length} icon={<Users className="h-5 w-5" />} hint={`${totals.activeWithAttendance} with attendance`} tone="teal" />
            <StatCard label="Total Days Worked" value={totals.totalDays} icon={<Calendar className="h-5 w-5" />} hint={`In ${monthLabel} ${year}`} tone="blue" />
            <StatCard label="Total Hours" value={Math.round((totals.totalMinutes / 60) * 10) / 10} icon={<Clock className="h-5 w-5" />} hint={formatMinutes(totals.totalMinutes)} tone="amber" />
            <StatCard label="Total Sessions" value={totals.totalSessions} icon={<TrendingUp className="h-5 w-5" />} hint="Clock-in sessions recorded" tone="slate" />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>Hours by Employee</CardTitle>
                <p className="mt-1 text-sm text-slate-500">Total working hours for {monthLabel} {year}.</p>
              </CardHeader>
              <CardContent>
                {chartData.length === 0 ? (
                  <EmptyState icon={<BarChart3 className="h-5 w-5" />} title="No attendance data" description="There are no recorded hours for the selected period." />
                ) : (
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                        <Tooltip
                          cursor={{ fill: "#f1f5f9" }}
                          contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }}
                          formatter={(value) => [`${value ?? 0} hrs`, "Total hours"]}
                          labelFormatter={(_, payload) => (payload?.[0]?.payload?.fullName as string) || ""}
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
                  <SummaryRow label="Reporting period" value={`${monthLabel} ${year}`} />
                  <SummaryRow label="Employees in report" value={String(visibleRows.length)} />
                  <SummaryRow label="Employees with attendance" value={String(totals.activeWithAttendance)} />
                  <SummaryRow label="Total sessions" value={String(totals.totalSessions)} />
                  <SummaryRow label="Total tracked time" value={formatMinutes(totals.totalMinutes)} />
                  <SummaryRow
                    label="Average per active employee"
                    value={totals.activeWithAttendance > 0 ? formatMinutes(Math.round(totals.totalMinutes / totals.activeWithAttendance)) : "0m"}
                  />
                </dl>
                <div className="mt-6 rounded-lg bg-teal-50 p-4 text-sm text-teal-900">
                  <p className="font-medium">Report note</p>
                  <p className="mt-1 text-teal-800/80">This report is generated from attendance records (mock data in development). When connected to the backend, it will reflect live MongoDB data.</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Employee Monthly Breakdown</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Detailed attendance totals per employee for the selected period.</p>
            </CardHeader>
            <CardContent className="p-0">
              {visibleRows.length === 0 ? (
                <div className="p-6">
                  <EmptyState icon={<BarChart3 className="h-5 w-5" />} title="No report data" description="No employees found for this report." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Employee</th>
                        <th className="px-5 py-3 font-semibold">Department</th>
                        <th className="px-5 py-3 font-semibold">Days Worked</th>
                        <th className="px-5 py-3 font-semibold">Sessions</th>
                        <th className="px-5 py-3 font-semibold">Total Time</th>
                        <th className="px-5 py-3 font-semibold">Total Hours</th>
                        <th className="px-5 py-3 font-semibold">Avg / Day</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleRows.map((r) => (
                        <tr key={r.employeeId} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3 font-medium text-slate-900">{r.employeeName}</td>
                          <td className="px-5 py-3 text-slate-600">{r.department}</td>
                          <td className="px-5 py-3 text-slate-700">{r.totalDays}</td>
                          <td className="px-5 py-3 text-slate-700">{r.sessionsCount}</td>
                          <td className="px-5 py-3 text-slate-700">{formatMinutes(r.totalMinutes)}</td>
                          <td className="px-5 py-3 font-medium text-slate-900">{r.totalHours}</td>
                          <td className="px-5 py-3 text-slate-700">{r.averageHoursPerDay} hrs</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-slate-200 bg-slate-50">
                      <tr>
                        <td className="px-5 py-3 font-semibold text-slate-900" colSpan={2}>Totals</td>
                        <td className="px-5 py-3 font-semibold text-slate-900">{totals.totalDays}</td>
                        <td className="px-5 py-3 font-semibold text-slate-900">{totals.totalSessions}</td>
                        <td className="px-5 py-3 font-semibold text-slate-900">{formatMinutes(totals.totalMinutes)}</td>
                        <td className="px-5 py-3 font-semibold text-slate-900">{Math.round((totals.totalMinutes / 60) * 100) / 100}</td>
                        <td className="px-5 py-3 text-slate-500">—</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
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
