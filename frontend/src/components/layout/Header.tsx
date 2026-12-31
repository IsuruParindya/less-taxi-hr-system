"use client";

import { Menu, Bell } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

const titles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/employees": "Employees",
  "/employees/new": "Add Employee",
  "/attendance": "Attendance",
  "/reports": "Reports",
  "/profile": "My Profile",
  "/admin/dashboard": "Dashboard",
  "/admin/employees": "Employees",
  "/admin/attendance-reports": "Attendance Reports",
  "/employee/dashboard": "Dashboard",
  "/employee/attendance": "Attendance",
};

function getTitle(pathname: string): string {
  if (titles[pathname]) return titles[pathname];
  if (pathname.includes("/employees/") && pathname.endsWith("/edit")) return "Edit Employee";
  if (pathname.includes("/employees/")) return "Employee Details";
  return "LessTaxi HR";
}

export function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const title = getTitle(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-md p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <p className="hidden text-xs text-slate-500 sm:block">LessTaxi HR & Attendance Management</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 sm:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
          System online
        </div>
        <button className="relative rounded-md p-2 text-slate-500 hover:bg-slate-100" aria-label="Notifications">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-teal-600"></span>
        </button>
        {user && (
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-slate-900">{user.name}</p>
            <p className="text-xs text-slate-500 capitalize">{user.role} &middot; {user.department}</p>
          </div>
        )}
      </div>
    </header>
  );
}
