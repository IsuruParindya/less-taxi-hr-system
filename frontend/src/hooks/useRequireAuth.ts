"use client";

import { useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export function useRequireAuth(allowedRoles?: Array<"admin" | "employee">) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const hadSession = useRef(false);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace(hadSession.current ? "/login" : `/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    hadSession.current = true;
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      router.replace(user.role === "admin" ? "/admin/dashboard" : "/employee/dashboard");
    }
  }, [user, isLoading, router, pathname, allowedRoles]);

  return { user, isLoading, isAuthorized: !!user && (!allowedRoles || allowedRoles.includes(user.role)) };
}
