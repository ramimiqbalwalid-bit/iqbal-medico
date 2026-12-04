
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { createEmployeeEmail } from "@/lib/auth";

function MedicalLogo() {
  return (
    <div className="medical-logo medical-pulse mx-auto mb-5 h-16 w-16 rounded-2xl">
      <svg viewBox="0 0 48 48" width="42" height="42" fill="none">
        <path
          d="M19 7h10v12h12v10H29v12H19V29H7V19h12V7Z"
          fill="white"
        />
      </svg>
    </div>
  );
}

export default function EmployeeLogin() {
  const router = useRouter();

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  // Check whether an approved employee is already logged in
  useEffect(() => {
    let active = true;

    async function checkEmployeeSession() {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) throw error;

        if (!session?.user) {
          if (active) setCheckingSession(false);
          return;
        }

        const { data: employee, error: employeeError } = await supabase
          .from("employees")
          .select("approval_status")
          .eq("id", session.user.id)
          .maybeSingle();

        if (employeeError) throw employeeError;

        if (employee?.approval_status === "approved") {
          if (active) router.replace("/employee/dashboard");
          return;
        }

        await supabase.auth.signOut();

        if (active) {
          setMessage(
            employee
              ? "Your account is waiting for Admin approval."
              : "Employee profile not found."
          );
          setCheckingSession(false);
        }
      } catch (error) {
        if (active) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Unable to verify employee session."
          );
          setCheckingSession(false);
        }
      }
    }

    checkEmployeeSession();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const loginEmail = createEmployeeEmail(userId);

      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password,
      });

      if (error) {
        throw new Error(error.message);
      }

      if (!data.user) {
        throw new Error("User account not found.");
      }

      const { data: employee, error: employeeError } = await supabase
        .from("employees")
        .select("approval_status")
        .eq("id", data.user.id)
        .maybeSingle();

      if (employeeError) {
        throw new Error(employeeError.message);
      }

      if (!employee) {
        await supabase.auth.signOut();
        throw new Error("Employee profile not found.");
      }

      if (employee.approval_status !== "approved") {
        await supabase.auth.signOut();
        throw new Error("Your account is waiting for Admin approval.");
      }

      router.replace("/employee/dashboard");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Login failed."
      );
    } finally {
      setLoading(false);
    }
  }

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 text-white">
        <div className="text-center">
          <div className="medical-logo mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-3xl">
            ✚
          </div>
          <p className="text-blue-300">Checking employee session...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10 text-white">
      <div className="medical-card medical-glow w-full max-w-md rounded-3xl border border-blue-500/25 bg-[#111B2D]/95 p-8 shadow-2xl shadow-blue-950/30">

        <MedicalLogo />

        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-wide">
            IQBAL <span className="text-yellow-400">MEDICO</span>
          </h1>

          <p className="mt-2 text-xs tracking-widest text-gray-500">
            EMPLOYEE ATTENDANCE SYSTEM
          </p>

          <div className="mt-7">
            <h2 className="text-2xl font-bold">
              Employee Login
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              Sign in using your Employee User ID
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Employee User ID
            </label>

            <input
              type="text"
              placeholder="Enter your User ID"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full rounded-xl border border-gray-700 bg-[#080D18] p-4 text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-gray-700 bg-[#080D18] p-4 pr-20 text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-blue-400 hover:text-blue-300"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 p-4 font-semibold transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Login to Employee Portal →"}
          </button>
        </form>

        {message && (
          <div className="mt-5 rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-4">
            <p className="break-words text-sm text-yellow-300">
              {message}
            </p>
          </div>
        )}

        <div className="mt-7 border-t border-white/10 pt-6 text-center">
          <p className="text-sm text-gray-400">
            First time here?
          </p>

          <Link
            href="/employee/register"
            className="mt-2 inline-block font-semibold text-blue-400 transition hover:text-blue-300"
          >
            Create Employee Account →
          </Link>

          <div className="mt-6">
            <Link
              href="/"
              className="text-sm text-gray-500 transition hover:text-white"
            >
              ← Back to Homepage
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
