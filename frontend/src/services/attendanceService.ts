import type {
  AttendanceApiSession,
  AttendanceFilters,
  AttendanceRecord,
  MonthlyAttendanceReport,
  TodayAttendance,
} from "@/types";
import { api } from "@/lib/api";
import { calcTotalMinutes } from "@/lib/utils";

function mapHistory(sessions: AttendanceApiSession[]): AttendanceRecord[] {
  const records = new Map<string, AttendanceRecord>();

  for (const session of sessions) {
    const date = session.date.slice(0, 10);
    let record = records.get(date);
    if (!record) {
      record = {
        id: date,
        employeeId: session.userId,
        date,
        sessions: [],
        totalMinutes: 0,
        status: "completed",
      };
      records.set(date, record);
    }
    record.sessions.push({
      id: session._id,
      clockIn: session.checkIn,
      clockOut: session.checkOut,
    });
  }

  return [...records.values()]
    .map((record) => {
      const sessions = record.sessions.sort((a, b) => a.clockIn.localeCompare(b.clockIn));
      const totalMinutes = calcTotalMinutes(sessions);
      const status: AttendanceRecord["status"] = sessions.some((session) => !session.clockOut)
        ? "in_progress"
        : "completed";
      return {
        ...record,
        sessions,
        totalMinutes,
        status,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const attendanceService = {
  async checkIn(): Promise<AttendanceApiSession> {
    const { data } = await api.post<AttendanceApiSession>("/attendance/check-in");
    return data;
  },

  async checkOut(): Promise<AttendanceApiSession> {
    const { data } = await api.post<AttendanceApiSession>("/attendance/check-out");
    return data;
  },

  async getToday(): Promise<TodayAttendance> {
    const { data } = await api.get<TodayAttendance>("/attendance/today");
    return data;
  },

  async getHistory(): Promise<AttendanceApiSession[]> {
    const { data } = await api.get<AttendanceApiSession[]>("/attendance/history");
    return data;
  },

  async list(filters?: AttendanceFilters): Promise<AttendanceRecord[]> {
    const { data } = await api.get<AttendanceApiSession[]>("/attendance/history");
    let records = mapHistory(data);
    if (filters?.employeeId) records = records.filter((record) => record.employeeId === filters.employeeId);
    if (filters?.dateFrom) records = records.filter((record) => record.date >= filters.dateFrom!);
    if (filters?.dateTo) records = records.filter((record) => record.date <= filters.dateTo!);
    if (filters?.status && filters.status !== "all") {
      records = records.filter((record) => record.status === filters.status);
    }
    return records;
  },

  async getMonthlyReport(employeeId: string, month: string): Promise<MonthlyAttendanceReport> {
    const { data } = await api.get<MonthlyAttendanceReport>("/attendance/report", {
      params: { employeeId, month },
    });
    return data;
  },
};
