export type Role = 'admin' | 'employee';
export type EmployeeStatus = 'active' | 'inactive';

export interface Employee {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  role: Role;
  status: EmployeeStatus;
  joinDate: string; // ISO date
  address?: string;
  emergencyContact?: string;
  avatarColor?: string;
}

export interface AttendanceSession {
  id: string;
  clockIn: string; // ISO datetime
  clockOut: string | null; // ISO datetime
  note?: string;
}

export interface AttendanceApiSession {
  _id: string;
  userId: string;
  date: string;
  checkIn: string;
  checkOut: string | null;
}

export interface TodayAttendance {
  date: string;
  isCheckedIn: boolean;
  activeSession: AttendanceApiSession | null;
  sessions: AttendanceApiSession[];
  totalHours: number;
}

export interface MonthlyReportSession {
  id: string;
  checkIn: string;
  checkOut: string | null;
  hours: number;
}

export interface DailyAttendanceReport {
  date: string;
  sessions: MonthlyReportSession[];
  totalHours: number;
}

export interface MonthlyAttendanceReport {
  employee: {
    _id?: string;
    employeeId?: string;
    fullName?: string;
    department?: string;
  };
  month: string;
  dailyReport: DailyAttendanceReport[];
  totalMonthlyHours: number;
}

export type AttendanceStatus = 'present' | 'in_progress' | 'completed' | 'absent';

export interface AttendanceRecord {
  id: string;
  employeeId: string; // Employee.id
  date: string; // YYYY-MM-DD
  sessions: AttendanceSession[];
  totalMinutes: number;
  status: AttendanceStatus;
}

export interface User {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  role: Role;
  department: string;
  position: string;
  avatarColor?: string;
}

export interface AuthUser {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  role: Role;
  mustChangePassword: boolean;
}

export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface EmployeeFilters {
  search?: string;
  department?: string;
  status?: EmployeeStatus | 'all';
  role?: Role | 'all';
}

export interface AttendanceFilters {
  employeeId?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: AttendanceStatus | 'all';
}

export interface DashboardStats {
  totalEmployees: number;
  activeEmployees: number;
  inactiveEmployees: number;
  presentToday: number;
  clockedInNow: number;
  totalHoursThisMonth: number;
}

export const DEPARTMENTS = [
  'Operations',
  'Engineering',
  'Human Resources',
  'Finance',
  'Marketing',
  'Customer Support',
] as const;

export type Department = (typeof DEPARTMENTS)[number];

export const POSITIONS = [
  'Software Engineer',
  'Senior Software Engineer',
  'HR Manager',
  'HR Officer',
  'Operations Manager',
  'Dispatcher',
  'Accountant',
  'Marketing Specialist',
  'Support Agent',
  'Product Manager',
] as const;
