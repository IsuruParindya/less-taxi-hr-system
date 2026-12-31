import type { AttendanceRecord, AttendanceSession, AttendanceFilters, MonthlyReportRow, AttendanceStatus } from "@/types";
import { MOCK_ATTENDANCE } from "@/data/mock";
import { STORAGE_KEYS, loadFromStorage, saveToStorage, delay } from "@/lib/storage";
import { uid, calcTotalMinutes, todayISO, nowISO, isSameMonth, fullName } from "@/lib/utils";
import { employeeService } from "@/services/employeeService";
// import { api } from "@/lib/api"; // Ready for backend: /attendance endpoints

function seed(): AttendanceRecord[] {
  const existing = loadFromStorage<AttendanceRecord[] | null>(STORAGE_KEYS.ATTENDANCE, null);
  if (existing && existing.length > 0) return existing;
  saveToStorage(STORAGE_KEYS.ATTENDANCE, MOCK_ATTENDANCE);
  return [...MOCK_ATTENDANCE];
}

function persist(list: AttendanceRecord[]) {
  saveToStorage(STORAGE_KEYS.ATTENDANCE, list);
}

function deriveStatus(sessions: AttendanceSession[]): AttendanceStatus {
  if (sessions.length === 0) return "absent";
  const hasOpen = sessions.some((s) => s.clockOut === null);
  if (hasOpen) return "in_progress";
  return "completed";
}

function normalizeRecord(record: AttendanceRecord): AttendanceRecord {
  const totalMinutes = calcTotalMinutes(record.sessions);
  return { ...record, totalMinutes, status: deriveStatus(record.sessions) };
}

export const attendanceService = {
  async list(filters?: AttendanceFilters): Promise<AttendanceRecord[]> {
    await delay(350);
    let list = seed().map(normalizeRecord);
    if (filters?.employeeId) list = list.filter((r) => r.employeeId === filters.employeeId);
    if (filters?.dateFrom) list = list.filter((r) => r.date >= filters.dateFrom!);
    if (filters?.dateTo) list = list.filter((r) => r.date <= filters.dateTo!);
    if (filters?.status && filters.status !== "all") list = list.filter((r) => r.status === filters.status);
    return list.sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return a.employeeId.localeCompare(b.employeeId);
    });
    // Backend: const { data } = await api.get<AttendanceRecord[]>("/attendance", { params: filters }); return data;
  },

  async getByEmployeeAndDate(employeeId: string, date: string): Promise<AttendanceRecord | null> {
    await delay(200);
    const list = seed().map(normalizeRecord);
    return list.find((r) => r.employeeId === employeeId && r.date === date) ?? null;
  },

  async getTodayForEmployee(employeeId: string): Promise<AttendanceRecord | null> {
    return this.getByEmployeeAndDate(employeeId, todayISO());
  },

  async clockIn(employeeId: string, note?: string): Promise<AttendanceRecord> {
    await delay(400);
    const list = seed();
    const today = todayISO();
    const idx = list.findIndex((r) => r.employeeId === employeeId && r.date === today);
    const session: AttendanceSession = { id: uid("ses"), clockIn: nowISO(), clockOut: null, note: note?.trim() || undefined };

    if (idx === -1) {
      const record: AttendanceRecord = {
        id: uid("att"),
        employeeId,
        date: today,
        sessions: [session],
        totalMinutes: 0,
        status: "in_progress",
      };
      const next = [record, ...list];
      persist(next);
      return record;
    }

    const existing = list[idx];
    const hasOpen = existing.sessions.some((s) => s.clockOut === null);
    if (hasOpen) throw new Error("You already have an active session. Please clock out first.");

    const updated = normalizeRecord({ ...existing, sessions: [...existing.sessions, session] });
    const next = [...list];
    next[idx] = updated;
    persist(next);
    return updated;
    // Backend: const { data } = await api.post<AttendanceRecord>("/attendance/clock-in", { employeeId, note }); return data;
  },

  async clockOut(employeeId: string, note?: string): Promise<AttendanceRecord> {
    await delay(400);
    const list = seed();
    const today = todayISO();
    const idx = list.findIndex((r) => r.employeeId === employeeId && r.date === today);
    if (idx === -1) throw new Error("No attendance record found for today. Clock in first.");

    const existing = list[idx];
    const openIdx = existing.sessions.findIndex((s) => s.clockOut === null);
    if (openIdx === -1) throw new Error("No active session to clock out from.");

    const sessions = existing.sessions.map((s, i) =>
      i === openIdx ? { ...s, clockOut: nowISO(), note: note?.trim() || s.note } : s
    );
    const updated = normalizeRecord({ ...existing, sessions });
    const next = [...list];
    next[idx] = updated;
    persist(next);
    return updated;
    // Backend: const { data } = await api.post<AttendanceRecord>("/attendance/clock-out", { employeeId, note }); return data;
  },

  async getMonthlyReport(year: number, month: number): Promise<MonthlyReportRow[]> {
    await delay(400);
    const [records, employees] = await Promise.all([this.list(), employeeService.list()]);
    const active = employees; // include all for reporting, show status in context
    const byEmployee = new Map<string, AttendanceRecord[]>();
    for (const r of records) {
      if (!isSameMonth(r.date, year, month)) continue;
      const arr = byEmployee.get(r.employeeId) || [];
      arr.push(r);
      byEmployee.set(r.employeeId, arr);
    }

    const rows: MonthlyReportRow[] = active.map((emp) => {
      const recs = byEmployee.get(emp.id) || [];
      const totalMinutes = recs.reduce((sum, r) => sum + r.totalMinutes, 0);
      const sessionsCount = recs.reduce((sum, r) => sum + r.sessions.length, 0);
      const totalDays = recs.filter((r) => r.sessions.length > 0).length;
      const totalHours = Math.round((totalMinutes / 60) * 100) / 100;
      const averageHoursPerDay = totalDays > 0 ? Math.round((totalHours / totalDays) * 100) / 100 : 0;
      return {
        employeeId: emp.id,
        employeeName: fullName(emp.firstName, emp.lastName),
        department: emp.department,
        totalDays,
        totalMinutes,
        totalHours,
        averageHoursPerDay,
        sessionsCount,
      };
    });

    return rows.sort((a, b) => b.totalMinutes - a.totalMinutes);
    // Backend: const { data } = await api.get<MonthlyReportRow[]>(`/reports/monthly`, { params: { year, month } }); return data;
  },
};
