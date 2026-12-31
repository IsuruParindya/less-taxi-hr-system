"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Calendar, Clock, LogIn, LogOut, RefreshCw, Timer } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { attendanceService } from "@/services/attendanceService";
import type { AttendanceApiSession, TodayAttendance } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { PageLoading } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { calcSessionMinutes, formatDate, formatMinutes, formatTime } from "@/lib/utils";

export function AttendancePage() {
  const { user } = useAuth();
  const [today, setToday] = useState<TodayAttendance | null>(null);
  const [history, setHistory] = useState<AttendanceApiSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [actionLoading, setActionLoading] = useState<"in" | "out" | null>(null);
  const loadRequest = useRef(0);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    const request = ++loadRequest.current;
    setLoading(true);
    setError(null);
    try {
      const [todayActivity, attendanceHistory] = await Promise.all([
        attendanceService.getToday(),
        attendanceService.getHistory(),
      ]);
      if (request !== loadRequest.current) return;
      setToday(todayActivity);
      setHistory(attendanceHistory);
    } catch (err) {
      if (request === loadRequest.current) {
        setError(err instanceof Error ? err.message : "Failed to load attendance.");
      }
    } finally {
      if (request === loadRequest.current) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void load(), 0);
    return () => {
      window.clearTimeout(timeout);
      loadRequest.current += 1;
    };
  }, [load]);

  const handleCheckIn = async () => {
    if (!user) return;
    setActionLoading("in");
    setNotice(null);
    try {
      await attendanceService.checkIn();
      setNotice({ type: "success", message: "Checked in successfully. Your session has started." });
      await load();
    } catch (err) {
      setNotice({ type: "error", message: err instanceof Error ? err.message : "Failed to check in." });
    } finally {
      setActionLoading(null);
    }
  };

  const handleCheckOut = async () => {
    if (!user) return;
    setActionLoading("out");
    setNotice(null);
    try {
      await attendanceService.checkOut();
      setNotice({ type: "success", message: "Checked out successfully. Your session has been recorded." });
      await load();
    } catch (err) {
      setNotice({ type: "error", message: err instanceof Error ? err.message : "Failed to check out." });
    } finally {
      setActionLoading(null);
    }
  };

  const isCheckedIn = today?.isCheckedIn === true;
  const todaySessions = today?.sessions ?? [];
  const todayMinutes = Math.round((today?.totalHours ?? 0) * 60);
  const historyMinutes = history.reduce(
    (total, session) => total + calcSessionMinutes(session.checkIn, session.checkOut),
    0,
  );
  const openSessions = history.filter((session) => !session.checkOut).length;

  return (
    <div>
      <PageHeader
        title="Attendance"
        description="Clock in/out and review your attendance history."
        action={
          <Button variant="outline" onClick={() => void load()} disabled={loading}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        }
      />

      {notice && <Alert variant={notice.type} message={notice.message} className="mb-4" onClose={() => setNotice(null)} />}
      {error && <Alert variant="error" title="Unable to load attendance" message={error} className="mb-4" />}

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>My Attendance Today</CardTitle>
            <p className="mt-1 text-sm text-slate-500">
              {today?.date
                ? formatDate(today.date)
                : new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
            </p>
          </CardHeader>
          <CardContent>
            <div className="mb-5 flex items-center justify-between rounded-lg bg-slate-50 p-4">
              <div>
                <p className="text-sm text-slate-500">Current status</p>
                <p className="mt-1 flex items-center gap-2 text-lg font-semibold text-slate-900">
                  <span className={`inline-block h-2.5 w-2.5 rounded-full ${isCheckedIn ? "bg-emerald-500" : "bg-slate-300"}`} />
                  {isCheckedIn ? "Checked in" : "Checked out"}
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
                onClick={handleCheckIn}
                loading={actionLoading === "in"}
                disabled={!today || today.isCheckedIn || actionLoading !== null}
              >
                <LogIn className="h-4 w-4" /> Check in
              </Button>
              <Button
                className="flex-1"
                variant="outline"
                onClick={handleCheckOut}
                loading={actionLoading === "out"}
                disabled={!today?.isCheckedIn || actionLoading !== null}
              >
                <LogOut className="h-4 w-4" /> Check out
              </Button>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              {isCheckedIn
                ? "You have an active session. Check out when you finish."
                : "Start a new session. You can check in multiple times per day."}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Today&rsquo;s Sessions</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Your sessions for today. Multiple sessions per day are supported.</p>
            </div>
            <Badge variant={isCheckedIn ? "warning" : "default"}>{todaySessions.length} session(s)</Badge>
          </CardHeader>
          <CardContent className="p-0">
            {loading && !today ? (
              <PageLoading message="Loading today's activity..." />
            ) : todaySessions.length === 0 ? (
              <div className="p-6">
                <EmptyState icon={<Clock className="h-5 w-5" />} title="No sessions today" description="Check in to start tracking your time for today." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">#</th>
                      <th className="px-5 py-3 font-semibold">Check in</th>
                      <th className="px-5 py-3 font-semibold">Check out</th>
                      <th className="px-5 py-3 font-semibold">Duration</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {todaySessions.map((session, index) => (
                      <tr key={session._id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3 text-slate-600">Session {index + 1}</td>
                        <td className="px-5 py-3 text-slate-700">{formatTime(session.checkIn)}</td>
                        <td className="px-5 py-3 text-slate-700">
                          {session.checkOut ? formatTime(session.checkOut) : <span className="text-amber-600">—</span>}
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-900">
                          {formatMinutes(calcSessionMinutes(session.checkIn, session.checkOut))}
                        </td>
                        <td className="px-5 py-3">
                          {session.checkOut ? <Badge variant="success">Completed</Badge> : <Badge variant="warning">In progress</Badge>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <CardTitle>My Attendance History</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Your past attendance sessions, newest first.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1"><Calendar className="h-4 w-4" />{history.length} session(s)</span>
              <span className="inline-flex items-center gap-1"><Timer className="h-4 w-4" />{formatMinutes(historyMinutes)} total</span>
              {openSessions > 0 && <span className="inline-flex items-center gap-1 text-amber-600"><span className="h-2 w-2 rounded-full bg-amber-500" />{openSessions} open</span>}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading && history.length === 0 ? (
            <PageLoading message="Loading attendance history..." />
          ) : history.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={<Calendar className="h-5 w-5" />} title="No attendance records yet" description="Your attendance history will appear here after you check in." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold">Check in</th>
                    <th className="px-5 py-3 font-semibold">Check out</th>
                    <th className="px-5 py-3 font-semibold">Duration</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((session) => (
                    <tr key={session._id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">{formatDate(session.date)}</td>
                      <td className="px-5 py-3 text-slate-700 whitespace-nowrap">{formatTime(session.checkIn)}</td>
                      <td className="px-5 py-3 text-slate-700 whitespace-nowrap">
                        {session.checkOut ? formatTime(session.checkOut) : <span className="text-amber-600">In progress</span>}
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-900">
                        {formatMinutes(calcSessionMinutes(session.checkIn, session.checkOut))}
                      </td>
                      <td className="px-5 py-3">
                        {session.checkOut ? <Badge variant="success">Completed</Badge> : <Badge variant="warning">In progress</Badge>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
