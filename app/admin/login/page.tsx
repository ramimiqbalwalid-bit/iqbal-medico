
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";

function MedicalLogo() {
  return (
    <div className="medical-logo medical-pulse mx-auto flex h-16 w-16 items-center justify-center rounded-2xl">
      <svg viewBox="0 0 48 48" width="42" height="42" fill="none">
        <path
          d="M19 7h10v12h12v10H29v12H19V29H7V19h12V7Z"
          fill="white"
        />
      </svg>
    </div>
  );
}

export default function AdminLogin() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  // Check existing admin session when the page opens
  useEffect(() => {
    let active = true;

    async function checkAdminSession() {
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

        const { data: admin, error: adminError } = await supabase
          .from("admin_users")
          .select("user_id")
          .eq("user_id", session.user.id)
          .maybeSingle();

        if (adminError) throw adminError;

        if (admin) {
          if (active) router.replace("/admin/dashboard");
        } else {
          await supabase.auth.signOut();

          if (active) {
            setMessage("Access denied. Admin account required.");
            setCheckingSession(false);
          }
        }
      } catch (error) {
        if (active) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Unable to verify admin session."
          );
          setCheckingSession(false);
        }
      }
    }

    checkAdminSession();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        throw new Error(`Login failed: ${error.message}`);
      }

      if (!data.user) {
        throw new Error("User information not found.");
      }

      const { data: admin, error: adminError } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (adminError) {
        throw new Error(
          `Admin verification failed: ${adminError.message}`
        );
      }

      if (!admin) {
        await supabase.auth.signOut();
        throw new Error("Access denied. Admin account required.");
      }

      router.replace("/admin/dashboard");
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
          <p className="text-blue-300">Checking admin session...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10 text-white">
      <div className="medical-card medical-glow w-full max-w-md rounded-3xl border border-blue-500/30 bg-[#111a2b]/95 p-8 shadow-2xl">

        <div className="mb-6 text-center">
          <MedicalLogo />

          <h1 className="mt-4 text-3xl font-bold tracking-wide">
            IQBAL <span className="text-yellow-400">MEDICO</span>
          </h1>

          <p className="mt-2 text-xs tracking-widest text-blue-300">
            HEALTHCARE MANAGEMENT SYSTEM
          </p>
        </div>

        <div className="mb-6 text-center">
          <div className="mb-3 text-3xl text-blue-400">✚</div>

          <h2 className="text-2xl font-bold text-white">
            Admin Login
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Sign in to your administration account
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-300">
              Admin Email
            </label>

            <input
              type="email"
              placeholder="Enter your admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-blue-900 bg-[#080d18] p-4 text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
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
                className="w-full rounded-xl border border-blue-900 bg-[#080d18] p-4 pr-20 text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-blue-400 hover:text-blue-300"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 p-4 font-semibold text-white shadow-lg shadow-blue-900/30 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Login to Admin Portal →"}
          </button>
        </form>

        {message && (
          <div className="mt-5 break-words rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-4 text-center text-sm text-yellow-300">
            {message}
          </div>
        )}

        <div className="mt-7 border-t border-gray-700 pt-5 text-center">
          <Link
            href="/"
            className="text-sm text-blue-400 transition hover:text-blue-300"
          >
            ← Back to Homepage
          </Link>
        </div>

        <p className="mt-5 text-center text-xs text-gray-500">
          Secure Administration Portal
        </p>
      </div>
    </main>
  );
}
