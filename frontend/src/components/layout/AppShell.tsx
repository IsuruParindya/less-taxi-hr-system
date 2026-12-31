"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { PageLoading } from "@/components/ui/Spinner";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const { isLoading, isAuthorized } = useRequireAuth();

  // While checking auth, show a clean loading state (prevents flash of protected content)
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <PageLoading message="Checking session..." />
      </div>
    );
  }

  if (!isAuthorized) {
    // redirect is handled by hook; render nothing to avoid flash
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <PageLoading message="Redirecting..." />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8" key={pathname}>
          {children}
        </main>
        <footer className="border-t border-slate-200 px-6 py-4 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} LessTaxi. HR & Attendance Management System. Built for the LessTaxi Software Engineer Trainee assignment.
        </footer>
      </div>
    </div>
  );
}
