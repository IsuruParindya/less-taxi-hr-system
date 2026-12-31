"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Car, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const requestedNext = searchParams.get("next");
  const next = requestedNext?.startsWith(user?.role === "admin" ? "/admin/" : "/employee/") &&
    !requestedNext.startsWith("//") &&
    !requestedNext.includes("\\")
    ? requestedNext
    : null;

  useEffect(() => {
    if (!user) return;
    router.replace(next ?? (user.role === "admin" ? "/admin/dashboard" : "/employee/dashboard"));
  }, [next, router, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError("Please enter both email and password.");
      return;
    }
    setLoading(true);
    try {
      await login({ email: email.trim(), password });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role: "admin" | "employee") => {
    if (role === "admin") {
      setEmail("admin@lesstaxi.com");
      setPassword("admin123");
    } else {
      setEmail("michael.chen@lesstaxi.com");
      setPassword("employee123");
    }
    setError(null);
  };

  return (
    <div className="w-full max-w-md">
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-sm">
          <Car className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">LessTaxi HR</h1>
        <p className="mt-1 text-sm text-slate-600">Sign in to the HR & Attendance Management System</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-slate-900">Welcome back</h2>
          <p className="mt-1 text-sm text-slate-500">Enter your credentials to access your account.</p>
        </div>

        {error && <Alert variant="error" message={error} className="mb-4" onClose={() => setError(null)} />}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@lesstaxi.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <div className="w-full">
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button type="submit" className="w-full" loading={loading}>
            Sign in
          </Button>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-500">
            <ShieldCheck className="h-4 w-4 text-teal-600" />
            <span>Development-only demo accounts</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => fillDemo("admin")}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:border-teal-300 hover:bg-teal-50"
            >
              <p className="text-xs font-semibold text-slate-800">Administrator</p>
              <p className="mt-0.5 text-[11px] text-slate-500">admin@lesstaxi.com</p>
            </button>
            <button
              type="button"
              onClick={() => fillDemo("employee")}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:border-teal-300 hover:bg-teal-50"
            >
              <p className="text-xs font-semibold text-slate-800">Employee</p>
              <p className="mt-0.5 text-[11px] text-slate-500">michael.chen@lesstaxi.com</p>
            </button>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
            Mock authentication for frontend development only. Real auth will be handled by the Express.js backend with secure credentials.
          </p>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} LessTaxi. All rights reserved.
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-teal-50/40 px-4 py-10">
      <Suspense fallback={<div className="text-sm text-slate-500">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
