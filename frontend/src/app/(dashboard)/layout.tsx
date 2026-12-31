import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageLoading } from "@/components/ui/Spinner";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-slate-50"><PageLoading message="Loading..." /></div>}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
