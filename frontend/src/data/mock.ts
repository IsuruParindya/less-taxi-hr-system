import type { Employee, AttendanceRecord, User } from "@/types";
import { todayISO } from "@/lib/utils";

/**
 * DEVELOPMENT-ONLY MOCK DATA
 * This file simulates the data that will come from the Express + MongoDB backend.
 * Remove/replace with real API calls when the backend is integrated.
 */

export const MOCK_USERS: (User & { password: string })[] = [
  {
    id: "emp_001",
    employeeId: "LT-1001",
    name: "Sarah Johnson",
    email: "admin@lesstaxi.com",
    password: "admin123",
    role: "admin",
    department: "Human Resources",
    position: "HR Manager",
    avatarColor: "#0f766e",
  },
  {
    id: "emp_002",
    employeeId: "LT-1002",
    name: "Michael Chen",
    email: "michael.chen@lesstaxi.com",
    password: "employee123",
    role: "employee",
    department: "Engineering",
    position: "Software Engineer",
    avatarColor: "#2563eb",
  },
  {
    id: "emp_003",
    employeeId: "LT-1003",
    name: "Aisha Patel",
    email: "aisha.patel@lesstaxi.com",
    password: "employee123",
    role: "employee",
    department: "Operations",
    position: "Operations Manager",
    avatarColor: "#7c3aed",
  },
];

const today = todayISO();
const d = (offset: number) => {
  const dt = new Date(today + "T00:00:00");
  dt.setDate(dt.getDate() + offset);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const day = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};
const t = (date: string, time: string) => `${date}T${time}:00`;

export const MOCK_EMPLOYEES: Employee[] = [
  {
    id: "emp_001",
    employeeId: "LT-1001",
    firstName: "Sarah",
    lastName: "Johnson",
    email: "admin@lesstaxi.com",
    phone: "+1 (555) 010-1001",
    department: "Human Resources",
    position: "HR Manager",
    role: "admin",
    status: "active",
    joinDate: "2023-01-15",
    address: "12 Harbor Ave, Boston, MA",
    emergencyContact: "+1 (555) 010-9001",
    avatarColor: "#0f766e",
  },
  {
    id: "emp_002",
    employeeId: "LT-1002",
    firstName: "Michael",
    lastName: "Chen",
    email: "michael.chen@lesstaxi.com",
    phone: "+1 (555) 010-1002",
    department: "Engineering",
    position: "Software Engineer",
    role: "employee",
    status: "active",
    joinDate: "2023-06-01",
    address: "88 Tech Park, Cambridge, MA",
    emergencyContact: "+1 (555) 010-9002",
    avatarColor: "#2563eb",
  },
  {
    id: "emp_003",
    employeeId: "LT-1003",
    firstName: "Aisha",
    lastName: "Patel",
    email: "aisha.patel@lesstaxi.com",
    phone: "+1 (555) 010-1003",
    department: "Operations",
    position: "Operations Manager",
    role: "employee",
    status: "active",
    joinDate: "2022-11-10",
    address: "45 Market St, Somerville, MA",
    emergencyContact: "+1 (555) 010-9003",
    avatarColor: "#7c3aed",
  },
  {
    id: "emp_004",
    employeeId: "LT-1004",
    firstName: "David",
    lastName: "Okafor",
    email: "david.okafor@lesstaxi.com",
    phone: "+1 (555) 010-1004",
    department: "Finance",
    position: "Accountant",
    role: "employee",
    status: "active",
    joinDate: "2024-02-20",
    address: "7 Beacon Hill, Boston, MA",
    emergencyContact: "+1 (555) 010-9004",
    avatarColor: "#dc2626",
  },
  {
    id: "emp_005",
    employeeId: "LT-1005",
    firstName: "Elena",
    lastName: "Rodriguez",
    email: "elena.rodriguez@lesstaxi.com",
    phone: "+1 (555) 010-1005",
    department: "Customer Support",
    position: "Support Agent",
    role: "employee",
    status: "active",
    joinDate: "2024-05-12",
    address: "210 Oak Lane, Quincy, MA",
    emergencyContact: "+1 (555) 010-9005",
    avatarColor: "#ea580c",
  },
  {
    id: "emp_006",
    employeeId: "LT-1006",
    firstName: "James",
    lastName: "Wilson",
    email: "james.wilson@lesstaxi.com",
    phone: "+1 (555) 010-1006",
    department: "Engineering",
    position: "Senior Software Engineer",
    role: "employee",
    status: "active",
    joinDate: "2022-08-03",
    address: "56 River Rd, Medford, MA",
    emergencyContact: "+1 (555) 010-9006",
    avatarColor: "#0891b2",
  },
  {
    id: "emp_007",
    employeeId: "LT-1007",
    firstName: "Priya",
    lastName: "Sharma",
    email: "priya.sharma@lesstaxi.com",
    phone: "+1 (555) 010-1007",
    department: "Marketing",
    position: "Marketing Specialist",
    role: "employee",
    status: "active",
    joinDate: "2024-09-01",
    address: "9 Pine St, Brookline, MA",
    emergencyContact: "+1 (555) 010-9007",
    avatarColor: "#be185d",
  },
  {
    id: "emp_008",
    employeeId: "LT-1008",
    firstName: "Tom",
    lastName: "Baker",
    email: "tom.baker@lesstaxi.com",
    phone: "+1 (555) 010-1008",
    department: "Operations",
    position: "Dispatcher",
    role: "employee",
    status: "inactive",
    joinDate: "2023-03-18",
    address: "33 Elm Ave, Salem, MA",
    emergencyContact: "+1 (555) 010-9008",
    avatarColor: "#64748b",
  },
];

// Attendance records: include multiple sessions per day for some employees, and recent days.
export const MOCK_ATTENDANCE: AttendanceRecord[] = [
  // Today - Sarah (admin) completed two sessions
  {
    id: "att_001",
    employeeId: "emp_001",
    date: today,
    sessions: [
      { id: "ses_001a", clockIn: t(today, "08:30"), clockOut: t(today, "12:15"), note: "Morning shift" },
      { id: "ses_001b", clockIn: t(today, "13:00"), clockOut: t(today, "17:10"), note: "Afternoon shift" },
    ],
    totalMinutes: 475,
    status: "completed",
  },
  // Today - Michael clocked in (in progress)
  {
    id: "att_002",
    employeeId: "emp_002",
    date: today,
    sessions: [
      { id: "ses_002a", clockIn: t(today, "09:05"), clockOut: null, note: "" },
    ],
    totalMinutes: 0,
    status: "in_progress",
  },
  // Today - Aisha two sessions, second in progress
  {
    id: "att_003",
    employeeId: "emp_003",
    date: today,
    sessions: [
      { id: "ses_003a", clockIn: t(today, "07:45"), clockOut: t(today, "11:30"), note: "Dispatch" },
      { id: "ses_003b", clockIn: t(today, "12:15"), clockOut: null, note: "Field coordination" },
    ],
    totalMinutes: 225,
    status: "in_progress",
  },
  // Today - David completed
  {
    id: "att_004",
    employeeId: "emp_004",
    date: today,
    sessions: [
      { id: "ses_004a", clockIn: t(today, "08:55"), clockOut: t(today, "17:05"), note: "" },
    ],
    totalMinutes: 490,
    status: "completed",
  },
  // Yesterday
  {
    id: "att_005",
    employeeId: "emp_001",
    date: d(-1),
    sessions: [
      { id: "ses_005a", clockIn: t(d(-1), "08:20"), clockOut: t(d(-1), "12:00") },
      { id: "ses_005b", clockIn: t(d(-1), "12:45"), clockOut: t(d(-1), "17:00") },
    ],
    totalMinutes: 475,
    status: "completed",
  },
  {
    id: "att_006",
    employeeId: "emp_002",
    date: d(-1),
    sessions: [
      { id: "ses_006a", clockIn: t(d(-1), "09:00"), clockOut: t(d(-1), "18:00") },
    ],
    totalMinutes: 540,
    status: "completed",
  },
  {
    id: "att_007",
    employeeId: "emp_003",
    date: d(-1),
    sessions: [
      { id: "ses_007a", clockIn: t(d(-1), "07:30"), clockOut: t(d(-1), "11:00") },
      { id: "ses_007b", clockIn: t(d(-1), "11:45"), clockOut: t(d(-1), "16:30") },
    ],
    totalMinutes: 495,
    status: "completed",
  },
  {
    id: "att_008",
    employeeId: "emp_005",
    date: d(-1),
    sessions: [
      { id: "ses_008a", clockIn: t(d(-1), "10:00"), clockOut: t(d(-1), "18:30") },
    ],
    totalMinutes: 510,
    status: "completed",
  },
  // 2 days ago
  {
    id: "att_009",
    employeeId: "emp_001",
    date: d(-2),
    sessions: [
      { id: "ses_009a", clockIn: t(d(-2), "08:35"), clockOut: t(d(-2), "17:20") },
    ],
    totalMinutes: 525,
    status: "completed",
  },
  {
    id: "att_010",
    employeeId: "emp_002",
    date: d(-2),
    sessions: [
      { id: "ses_010a", clockIn: t(d(-2), "09:10"), clockOut: t(d(-2), "12:30") },
      { id: "ses_010b", clockIn: t(d(-2), "13:30"), clockOut: t(d(-2), "18:10") },
    ],
    totalMinutes: 480,
    status: "completed",
  },
  {
    id: "att_011",
    employeeId: "emp_004",
    date: d(-2),
    sessions: [
      { id: "ses_011a", clockIn: t(d(-2), "08:50"), clockOut: t(d(-2), "17:00") },
    ],
    totalMinutes: 490,
    status: "completed",
  },
  {
    id: "att_012",
    employeeId: "emp_006",
    date: d(-2),
    sessions: [
      { id: "ses_012a", clockIn: t(d(-2), "08:00"), clockOut: t(d(-2), "16:30") },
    ],
    totalMinutes: 510,
    status: "completed",
  },
  // 3 days ago
  {
    id: "att_013",
    employeeId: "emp_001",
    date: d(-3),
    sessions: [
      { id: "ses_013a", clockIn: t(d(-3), "08:30"), clockOut: t(d(-3), "17:00") },
    ],
    totalMinutes: 510,
    status: "completed",
  },
  {
    id: "att_014",
    employeeId: "emp_003",
    date: d(-3),
    sessions: [
      { id: "ses_014a", clockIn: t(d(-3), "07:50"), clockOut: t(d(-3), "12:10") },
      { id: "ses_014b", clockIn: t(d(-3), "13:00"), clockOut: t(d(-3), "16:45") },
    ],
    totalMinutes: 485,
    status: "completed",
  },
  {
    id: "att_015",
    employeeId: "emp_005",
    date: d(-3),
    sessions: [
      { id: "ses_015a", clockIn: t(d(-3), "10:00"), clockOut: t(d(-3), "19:00") },
    ],
    totalMinutes: 540,
    status: "completed",
  },
  {
    id: "att_016",
    employeeId: "emp_007",
    date: d(-3),
    sessions: [
      { id: "ses_016a", clockIn: t(d(-3), "09:15"), clockOut: t(d(-3), "17:45") },
    ],
    totalMinutes: 510,
    status: "completed",
  },
  // 4 days ago
  {
    id: "att_017",
    employeeId: "emp_002",
    date: d(-4),
    sessions: [
      { id: "ses_017a", clockIn: t(d(-4), "09:00"), clockOut: t(d(-4), "17:30") },
    ],
    totalMinutes: 510,
    status: "completed",
  },
  {
    id: "att_018",
    employeeId: "emp_004",
    date: d(-4),
    sessions: [
      { id: "ses_018a", clockIn: t(d(-4), "08:45"), clockOut: t(d(-4), "12:00") },
      { id: "ses_018b", clockIn: t(d(-4), "12:45"), clockOut: t(d(-4), "17:15") },
    ],
    totalMinutes: 465,
    status: "completed",
  },
  {
    id: "att_019",
    employeeId: "emp_006",
    date: d(-4),
    sessions: [
      { id: "ses_019a", clockIn: t(d(-4), "08:10"), clockOut: t(d(-4), "16:40") },
    ],
    totalMinutes: 510,
    status: "completed",
  },
  // 5 days ago
  {
    id: "att_020",
    employeeId: "emp_001",
    date: d(-5),
    sessions: [
      { id: "ses_020a", clockIn: t(d(-5), "08:25"), clockOut: t(d(-5), "16:55") },
    ],
    totalMinutes: 510,
    status: "completed",
  },
  {
    id: "att_021",
    employeeId: "emp_003",
    date: d(-5),
    sessions: [
      { id: "ses_021a", clockIn: t(d(-5), "07:40"), clockOut: t(d(-5), "16:10") },
    ],
    totalMinutes: 510,
    status: "completed",
  },
  {
    id: "att_022",
    employeeId: "emp_007",
    date: d(-5),
    sessions: [
      { id: "ses_022a", clockIn: t(d(-5), "09:00"), clockOut: t(d(-5), "13:00") },
      { id: "ses_022b", clockIn: t(d(-5), "14:00"), clockOut: t(d(-5), "18:00") },
    ],
    totalMinutes: 480,
    status: "completed",
  },
];
