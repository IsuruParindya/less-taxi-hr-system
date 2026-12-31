"use client";

import { useEffect, useState, useCallback } from "react";
import { Clock, LogIn, LogOut, Calendar, Filter, X, RefreshCw, Timer } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { attendanceService } from "@/services/attendanceService";
import { employeeService } from "@/services/employeeService";
import type { AttendanceRecord, Employee, AttendanceStatus } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Alert } from "@/components/ui/Alert";
import { PageLoading } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";

import { formatTime, formatMinutes, todayISO, fullName, calcTotalMinutes, calcSessionMinutes } from "@/lib/utils";

export function AttendancePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [actionLoading, setActionLoading] = useState<"in" | "out" | null>(null);


  // filters
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().slice(0, 10);
  });
  const [dateTo, setDateTo] = useState(() => todayISO());
  const [statusFilter, setStatusFilter] = useState<"all" | AttendanceStatus>("all");
  const [employeeFilter, setEmployeeFilter] = useState<string>("all");



  const load = useCallback(async () => {
    if (!user) return;
    try {
      setError(null);
      const [emps, att] = await Promise.all([
        isAdmin ? employeeService.list() : Promise.resolve([] as Employee[]),
        attendanceService.list({
          employeeId: isAdmin ? (employeeFilter !== "all" ? employeeFilter : undefined) : user.id,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          status: statusFilter,
        }),
      ]);
      setEmployees(emps);
      setRecords(att);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load attendance.");
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin, employeeFilter, dateFrom, dateTo, statusFilter]);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      if (!user) return;
      try {
        const [emps, att] = await Promise.all([
          isAdmin ? employeeService.list() : Promise.resolve([] as Employee[]),
          attendanceService.list({
            employeeId: isAdmin ? (employeeFilter !== "all" ? employeeFilter : undefined) : user.id,
            dateFrom: dateFrom || undefined,
            dateTo: dateTo || undefined,
            status: statusFilter,
          }),
        ]);
        if (!mounted) return;
        setEmployees(emps);
        setRecords(att);
      } catch (e) {
        if (!mounted) return;
        setError(e instanceof Error ? e.message : "Failed to load attendance.");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void run();
    return () => { mounted = false; };
  }, [user, isAdmin, employeeFilter, dateFrom, dateTo, statusFilter]);

  // For employee view, we also need today's record even if filters hide it; fetch separately
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);
  const loadToday = useCallback(async () => {
    if (!user) return;
    const rec = await attendanceService.getTodayForEmployee(user.id);
    setTodayRecord(rec);
  }, [user]);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      if (!user) return;
      const rec = await attendanceService.getTodayForEmployee(user.id);
      if (mounted) setTodayRecord(rec);
    };
    void run();
    return () => { mounted = false; };
  }, [user]);

  const activeToday = todayRecord?.sessions.find((s) => s.clockOut === null) || null;
  const isClockedIn = !!activeToday;
  const todayMinutes = todayRecord ? calcTotalMinutes(todayRecord.sessions) : 0;

  const handleClockIn = async () => {
    if (!user) return;
    setActionLoading("in");
    setNotice(null);
    try {
      await attendanceService.clockIn(user.id);
      setNotice({ type: "success", message: "Clocked in successfully. Your session has started." });
      await Promise.all([load(), loadToday()]);
    } catch (e) {
      setNotice({ type: "error", message: e instanceof Error ? e.message : "Failed to clock in." });
    } finally {
      setActionLoading(null);
    }
  };

  const handleClockOut = async () => {
    if (!user) return;
    setActionLoading("out");
    setNotice(null);
    try {
      await attendanceService.clockOut(user.id);
      setNotice({ type: "success", message: "Clocked out successfully. Your session has been recorded." });
      await Promise.all([load(), loadToday()]);
    } catch (e) {
      setNotice({ type: "error", message: e instanceof Error ? e.message : "Failed to clock out." });
    } finally {
      setActionLoading(null);
    }
  };

  const getEmployee = (id: string) => employees.find((e) => e.id === id);

  const clearFilters = () => {
    setDateFrom(() => { const d = new Date(); d.setDate(d.getDate() - 7); return d.toISOString().slice(0, 10); });
    setDateTo(todayISO());
    setStatusFilter("all");
    setEmployeeFilter("all");
  };

  const hasNonDefaultFilters = statusFilter !== "all" || employeeFilter !== "all";

  // summary stats for displayed records
  const totalMinutes = records.reduce((sum, r) => sum + calcTotalMinutes(r.sessions), 0);
  const openSessions = records.filter((r) => r.status === "in_progress").length;

  return (
    <div>
      <PageHeader
        title="Attendance"
        description={isAdmin ? "Track employee attendance, sessions, and working hours." : "Clock in/out and review your attendance history."}
        action={
          <Button variant="outline" onClick={() => { load(); loadToday(); }}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        }
      />

      {notice && <Alert variant={notice.type} message={notice.message} className="mb-4" onClose={() => setNotice(null)} />}
      {error && <Alert variant="error" title="Error" message={error} className="mb-4" />}

      {/* Personal clock card - shown for everyone (admins can also clock themselves) */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>My Attendance Today</CardTitle>
            <p className="mt-1 text-sm text-slate-500">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
          </CardHeader>
          <CardContent>
            <div className="mb-5 flex items-center justify-between rounded-lg bg-slate-50 p-4">
              <div>
                <p className="text-sm text-slate-500">Current status</p>
                <p className="mt-1 flex items-center gap-2 text-lg font-semibold text-slate-900">
                  <span className={`inline-block h-2.5 w-2.5 rounded-full ${isClockedIn ? "bg-emerald-500" : "bg-slate-300"}`} />
                  {isClockedIn ? "Clocked in" : "Clocked out"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-500">Today total</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">{formatMinutes(todayMinutes)}</p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                className="flex-1"
                onClick={handleClockIn}
                loading={actionLoading === "in"}
                disabled={isClockedIn || actionLoading !== null}
              >
                <LogIn className="h-4 w-4" /> Clock In
              </Button>
              <Button
                className="flex-1"
                variant="outline"
                onClick={handleClockOut}
                loading={actionLoading === "out"}
                disabled={!isClockedIn || actionLoading !== null}
              >
                <LogOut className="h-4 w-4" /> Clock Out
              </Button>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              {isClockedIn
                ? "You have an active session. Clock out when you finish, or clock in again later for multiple sessions."
                : "Start a new session. You can clock in multiple times per day."}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Today&rsquo;s Sessions</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Your sessions for today. Multiple sessions per day are supported.</p>
            </div>
            <Badge variant={isClockedIn ? "warning" : "default"}>{todayRecord?.sessions.length || 0} session(s)</Badge>
          </CardHeader>
          <CardContent className="p-0">
            {!todayRecord || todayRecord.sessions.length === 0 ? (
              <div className="p-6">
                <EmptyState icon={<Clock className="h-5 w-5" />} title="No sessions today" description="Clock in to start tracking your time for today." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">#</th>
                      <th className="px-5 py-3 font-semibold">Clock In</th>
                      <th className="px-5 py-3 font-semibold">Clock Out</th>
                      <th className="px-5 py-3 font-semibold">Duration</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {todayRecord.sessions.map((s, idx) => {
                      const mins = calcSessionMinutes(s.clockIn, s.clockOut);
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3 text-slate-600">Session {idx + 1}</td>
                          <td className="px-5 py-3 text-slate-700">{formatTime(s.clockIn)}</td>
                          <td className="px-5 py-3 text-slate-700">{s.clockOut ? formatTime(s.clockOut) : <span className="text-amber-600">—</span>}</td>
                          <td className="px-5 py-3 font-medium text-slate-900">{formatMinutes(mins)}</td>
                          <td className="px-5 py-3">
                            {s.clockOut ? <Badge variant="success">Completed</Badge> : <Badge variant="warning">In progress</Badge>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* History / admin view */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <CardTitle>{isAdmin ? "Attendance Records" : "My Attendance History"}</CardTitle>
              <p className="mt-1 text-sm text-slate-500">
                {isAdmin ? "Review attendance across all employees." : "Your past attendance records and sessions."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1"><Calendar className="h-4 w-4" />{records.length} record(s)</span>
              <span className="inline-flex items-center gap-1"><Timer className="h-4 w-4" />{formatMinutes(totalMinutes)} total</span>
              {openSessions > 0 && <span className="inline-flex items-center gap-1 text-amber-600"><span className="h-2 w-2 rounded-full bg-amber-500" />{openSessions} open</span>}
            </div>
          </div>
        </CardHeader>
        <div className="border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-800 mb-3">
            <Filter className="h-4 w-4 text-slate-500" /> Filters
          </div>
          <div className={`grid grid-cols-1 gap-4 ${isAdmin ? "md:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-3"}`}>
            {isAdmin && (
              <Select
                label="Employee"
                value={employeeFilter}
                onChange={(e) => setEmployeeFilter(e.target.value)}
                options={[
                  { value: "all", label: "All employees" },
                  ...employees.map((e) => ({ value: e.id, label: `${fullName(e.firstName, e.lastName)} (${e.employeeId})` })),
                ]}
              />
            )}
            <Input label="From date" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            <Input label="To date" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | AttendanceStatus)}
              options={[
                { value: "all", label: "All statuses" },
                { value: "in_progress", label: "In progress" },
                { value: "completed", label: "Completed" },
              ]}
            />
          </div>
          {hasNonDefaultFilters && (
            <div className="mt-3 flex justify-end">
              <button onClick={clearFilters} className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
                <X className="h-4 w-4" /> Reset filters
              </button>
            </div>
          )}
        </div>

        <CardContent className="p-0">
          {loading ? (
            <PageLoading message="Loading attendance records..." />
          ) : records.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Calendar className="h-5 w-5" />}
                title="No attendance records found"
                description="Try adjusting the date range or filters, or clock in to create a record."
                action={hasNonDefaultFilters ? <Button variant="outline" onClick={clearFilters}>Reset filters</Button> : undefined}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    {isAdmin && <th className="px-5 py-3 font-semibold">Employee</th>}
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold">Sessions</th>
                    <th className="px-5 py-3 font-semibold">Clock In</th>
                    <th className="px-5 py-3 font-semibold">Clock Out</th>
                    <th className="px-5 py-3 font-semibold">Total</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((r) => {
                    const emp = getEmployee(r.employeeId);
                    const first = r.sessions[0];
                    const last = r.sessions[r.sessions.length - 1];
                    const total = calcTotalMinutes(r.sessions);
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/60">
                        {isAdmin && (
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <Avatar firstName={emp?.firstName || "?"} lastName={emp?.lastName || "?"} color={emp?.avatarColor} size="sm" />
                              <div>
                                <p className="font-medium text-slate-900">{emp ? fullName(emp.firstName, emp.lastName) : r.employeeId}</p>
                                <p className="text-xs text-slate-500">{emp?.employeeId || ""}</p>
                              </div>
                            </div>
                          </td>
                        )}
                        <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">{r.date}</td>
                        <td className="px-5 py-3 text-slate-700">
                          <span className="inline-flex items-center gap-1">
                            {r.sessions.length}
                            {r.sessions.length > 1 && <span className="text-xs text-slate-400">(multi)</span>}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-slate-700 whitespace-nowrap">{first ? formatTime(first.clockIn) : "-"}</td>
                        <td className="px-5 py-3 text-slate-700 whitespace-nowrap">
                          {last?.clockOut ? formatTime(last.clockOut) : <span className="text-amber-600">In progress</span>}
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-900">{formatMinutes(total)}</td>
                        <td className="px-5 py-3">
                          {r.status === "in_progress" ? <Badge variant="warning">In progress</Badge> : <Badge variant="success">Completed</Badge>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
