"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, UserCheck, Clock, Timer, CalendarDays, ArrowRight, TrendingUp, UserX } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { employeeService } from "@/services/employeeService";
import { attendanceService } from "@/services/attendanceService";
import type { Employee, AttendanceRecord, DashboardStats } from "@/types";
import { StatCard } from "@/components/ui/StatCard";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageLoading } from "@/components/ui/Spinner";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { Avatar } from "@/components/ui/Avatar";
import { formatTime, formatMinutes, todayISO, fullName, calcTotalMinutes } from "@/lib/utils";

export function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [todayRecords, setTodayRecords] = useState<AttendanceRecord[]>([]);
  const [myRecords, setMyRecords] = useState<AttendanceRecord[]>([]);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const today = todayISO();
        if (user?.role === "admin") {
          const [emps, todayAtt] = await Promise.all([
            employeeService.list(),
            attendanceService.list({ dateFrom: today, dateTo: today }),
          ]);
          if (!mounted) return;
          setEmployees(emps);
          setTodayRecords(todayAtt);
        } else if (user) {
          const [myAtt, todayAtt] = await Promise.all([
            attendanceService.list({ employeeId: user.id }),
            attendanceService.list({ employeeId: user.id, dateFrom: today, dateTo: today }),
          ]);
          if (!mounted) return;
          setMyRecords(myAtt);
          setTodayRecords(todayAtt);
        }
      } catch (e) {
        if (!mounted) return;
        setError(e instanceof Error ? e.message : "Failed to load dashboard data.");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [user]);

  if (loading) return <PageLoading message="Loading dashboard..." />;
  if (error) return <Alert variant="error" title="Could not load dashboard" message={error} />;
  if (!user) return null;

  if (user.role === "admin") return <AdminDashboard employees={employees} todayRecords={todayRecords} />;
  return <EmployeeDashboard userName={user.fullName} todayRecords={todayRecords} myRecords={myRecords} />;
}

function AdminDashboard({ employees, todayRecords }: { employees: Employee[]; todayRecords: AttendanceRecord[] }) {
  const active = employees.filter((e) => e.status === "active");
  const inactive = employees.filter((e) => e.status === "inactive");
  const presentToday = todayRecords.filter((r) => r.sessions.length > 0).length;
  const clockedInNow = todayRecords.filter((r) => r.status === "in_progress").length;

  const stats: DashboardStats = {
    totalEmployees: employees.length,
    activeEmployees: active.length,
    inactiveEmployees: inactive.length,
    presentToday,
    clockedInNow,
    totalHoursThisMonth: 0,
  };

  const recent = [...todayRecords]
    .sort((a, b) => {
      const aLast = a.sessions[a.sessions.length - 1]?.clockIn || "";
      const bLast = b.sessions[b.sessions.length - 1]?.clockIn || "";
      return bLast.localeCompare(aLast);
    })
    .slice(0, 6);

  const getEmployee = (id: string) => employees.find((e) => e.id === id);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Overview of your workforce and today's attendance activity."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Employees" value={stats.totalEmployees} icon={<Users className="h-5 w-5" />} hint={`${stats.activeEmployees} active, ${stats.inactiveEmployees} inactive`} tone="teal" />
        <StatCard label="Present Today" value={stats.presentToday} icon={<UserCheck className="h-5 w-5" />} hint="Employees with attendance today" tone="blue" />
        <StatCard label="Clocked In Now" value={stats.clockedInNow} icon={<Clock className="h-5 w-5" />} hint="Active sessions right now" tone="amber" />
        <StatCard label="Inactive Employees" value={stats.inactiveEmployees} icon={<UserX className="h-5 w-5" />} hint="Deactivated accounts" tone="slate" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Today&rsquo;s Attendance</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Real-time view of employee attendance for today.</p>
            </div>
            <Link href="/admin/attendance-reports" className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {recent.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<CalendarDays className="h-5 w-5" />}
                  title="No attendance recorded today"
                  description="Attendance records will appear here when employees clock in."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Employee</th>
                      <th className="px-5 py-3 font-semibold">Sessions</th>
                      <th className="px-5 py-3 font-semibold">Clock In</th>
                      <th className="px-5 py-3 font-semibold">Clock Out</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recent.map((r) => {
                      const emp = getEmployee(r.employeeId);
                      const first = r.sessions[0];
                      const last = r.sessions[r.sessions.length - 1];
                      return (
                        <tr key={r.id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <Avatar firstName={emp?.firstName || "?"} lastName={emp?.lastName || "?"} color={emp?.avatarColor} size="sm" />
                              <div>
                                <p className="font-medium text-slate-900">{emp ? fullName(emp.firstName, emp.lastName) : "Unknown"}</p>
                                <p className="text-xs text-slate-500">{emp?.department || "-"}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-slate-700">{r.sessions.length}</td>
                          <td className="px-5 py-3 text-slate-700">{first ? formatTime(first.clockIn) : "-"}</td>
                          <td className="px-5 py-3 text-slate-700">{last?.clockOut ? formatTime(last.clockOut) : <span className="text-amber-600">In progress</span>}</td>
                          <td className="px-5 py-3"><StatusBadge status={r.status} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <p className="mt-1 text-sm text-slate-500">Common tasks for administrators.</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <QuickAction href="/admin/employees/new" title="Add new employee" description="Create an employee profile" icon={<Users className="h-4 w-4" />} />
            <QuickAction href="/admin/employees" title="Manage employees" description="View, edit, or deactivate staff" icon={<UserCheck className="h-4 w-4" />} />
            <QuickAction href="/admin/attendance-reports" title="Review attendance" description="Track daily clock-ins and sessions" icon={<Clock className="h-4 w-4" />} />
            <QuickAction href="/admin/attendance-reports" title="Monthly reports" description="View hours and attendance summaries" icon={<TrendingUp className="h-4 w-4" />} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Workforce Snapshot</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Recently added active employees.</p>
            </div>
            <Link href="/admin/employees" className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800">
              Manage <ArrowRight className="h-4 w-4" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Employee</th>
                    <th className="px-5 py-3 font-semibold">ID</th>
                    <th className="px-5 py-3 font-semibold">Department</th>
                    <th className="px-5 py-3 font-semibold">Position</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.filter(e => e.status === "active").slice(0, 5).map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar firstName={emp.firstName} lastName={emp.lastName} color={emp.avatarColor} size="sm" />
                          <div>
                            <p className="font-medium text-slate-900">{fullName(emp.firstName, emp.lastName)}</p>
                            <p className="text-xs text-slate-500">{emp.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{emp.employeeId}</td>
                      <td className="px-5 py-3 text-slate-600">{emp.department}</td>
                      <td className="px-5 py-3 text-slate-600">{emp.position}</td>
                      <td className="px-5 py-3"><Badge variant={emp.status === "active" ? "success" : "muted"}>{emp.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function EmployeeDashboard({ userName, todayRecords, myRecords }: { userName: string; todayRecords: AttendanceRecord[]; myRecords: AttendanceRecord[] }) {
  const today = todayRecords[0] || null;
  const totalMinutesToday = today ? calcTotalMinutes(today.sessions) : 0;
  const isClockedIn = today?.status === "in_progress";
  const sessionsToday = today?.sessions.length || 0;

  const now = new Date();
  const thisMonth = myRecords.filter((r) => {
    const d = new Date(r.date + "T00:00:00");
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  const monthMinutes = thisMonth.reduce((sum, r) => sum + calcTotalMinutes(r.sessions), 0);
  const daysWorked = thisMonth.filter((r) => r.sessions.length > 0).length;

  const recent = [...myRecords].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${userName.split(" ")[0]}`}
        description={"Here’s your attendance overview for today and this month."}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Today's Status" value={isClockedIn ? "Clocked In" : today ? "Clocked Out" : "Not Started"} icon={<Clock className="h-5 w-5" />} hint={sessionsToday > 0 ? `${sessionsToday} session(s) today` : "No sessions yet"} tone={isClockedIn ? "amber" : "teal"} />
        <StatCard label="Time Today" value={formatMinutes(totalMinutesToday)} icon={<Timer className="h-5 w-5" />} hint="Total tracked time today" tone="blue" />
        <StatCard label="This Month" value={formatMinutes(monthMinutes)} icon={<TrendingUp className="h-5 w-5" />} hint="Total hours this month" tone="teal" />
        <StatCard label="Days Worked" value={daysWorked} icon={<CalendarDays className="h-5 w-5" />} hint="Days with attendance this month" tone="slate" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Recent Attendance</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Your latest attendance records.</p>
            </div>
            <Link href="/employee/attendance" className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800">
              Go to attendance <ArrowRight className="h-4 w-4" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {recent.length === 0 ? (
              <div className="p-6">
                <EmptyState icon={<CalendarDays className="h-5 w-5" />} title="No attendance records yet" description="Your attendance history will appear here once you clock in." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Date</th>
                      <th className="px-5 py-3 font-semibold">Sessions</th>
                      <th className="px-5 py-3 font-semibold">Total Time</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recent.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3 font-medium text-slate-900">{r.date}</td>
                        <td className="px-5 py-3 text-slate-700">{r.sessions.length}</td>
                        <td className="px-5 py-3 text-slate-700">{formatMinutes(calcTotalMinutes(r.sessions))}</td>
                        <td className="px-5 py-3"><StatusBadge status={r.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <p className="mt-1 text-sm text-slate-500">What would you like to do?</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <QuickAction href="/employee/attendance" title={isClockedIn ? "Clock out" : "Clock in"} description={isClockedIn ? "End your active session" : "Start a new work session"} icon={<Clock className="h-4 w-4" />} />
            <QuickAction href="/employee/attendance" title="View attendance history" description="See your past sessions and hours" icon={<CalendarDays className="h-4 w-4" />} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "in_progress") return <Badge variant="warning">In progress</Badge>;
  if (status === "completed") return <Badge variant="success">Completed</Badge>;
  if (status === "present") return <Badge variant="info">Present</Badge>;
  return <Badge variant="muted">Absent</Badge>;
}

function QuickAction({ href, title, description, icon }: { href: string; title: string; description: string; icon: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:border-teal-200 hover:bg-teal-50/40">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-teal-50 text-teal-700">{icon}</div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900">{title}</p>
        <p className="text-xs text-slate-500">{description}</p>
      </div>
    </Link>
  );
}
