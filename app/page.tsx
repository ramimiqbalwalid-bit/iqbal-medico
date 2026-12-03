
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

function MedicalLogo() {
  return (
    <div className="medical-logo medical-pulse h-12 w-12">
      <svg
        viewBox="0 0 48 48"
        width="34"
        height="34"
        fill="none"
        aria-label="Iqbal Medico Medical Logo"
      >
        <path
          d="M19 7h10v12h12v10H29v12H19V29H7V19h12V7Z"
          fill="white"
        />
      </svg>
    </div>
  );
}

export default function Home() {
  const [time, setTime] = useState("");
  const [date, setDate] = useState("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();

      setTime(
        new Intl.DateTimeFormat("en-BD", {
          timeZone: "Asia/Dhaka",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        }).format(now)
      );

      setDate(
        new Intl.DateTimeFormat("en-BD", {
          timeZone: "Asia/Dhaka",
          weekday: "long",
          day: "2-digit",
          month: "long",
          year: "numeric",
        }).format(now)
      );
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <main className="min-h-screen text-white">

      {/* Navigation */}
      <nav className="flex items-center justify-between border-b border-white/10 px-6 py-5 md:px-12">
        <div className="flex items-center gap-3">
          <MedicalLogo />

          <div>
            <h1 className="text-xl font-bold tracking-wide">
              IQBAL <span className="text-yellow-400">MEDICO</span>
            </h1>
            <p className="text-xs text-gray-400">
              Employee Attendance System
            </p>
          </div>
        </div>

        <div className="hidden text-sm text-gray-400 md:block">
          Bangladesh Standard Time
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <div className="grid items-center gap-12 md:grid-cols-2">

          <div>
            <div className="mb-6 inline-flex rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-sm text-blue-300">
              <span className="medical-heartbeat mr-2">✚</span>
              Employee Attendance Portal
            </div>

            <h2 className="text-4xl font-bold leading-tight md:text-6xl">
              Welcome to
              <span className="block text-blue-500">
                Iqbal Medico
              </span>
            </h2>

            <p className="mt-6 max-w-lg leading-8 text-gray-400">
              A simple and modern QR-based attendance management
              system for Iqbal Medico employees.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#employee"
                className="rounded-xl bg-blue-600 px-7 py-4 font-semibold transition hover:bg-blue-700"
              >
                Employee Portal →
              </a>

              <a
                href="#admin"
                className="rounded-xl border border-yellow-500/50 px-7 py-4 font-semibold text-yellow-400 transition hover:bg-yellow-500/10"
              >
                Admin Portal
              </a>
            </div>
          </div>

          {/* Live Clock */}
          <div className="medical-card medical-glow rounded-3xl border border-blue-500/20 bg-[#111B2D]/95 p-8 shadow-2xl shadow-blue-950/30">

            <div className="mb-6 flex items-center justify-between">
              <span className="text-sm text-gray-400">
                CURRENT DATE & TIME
              </span>

              <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs text-green-400">
                ● LIVE
              </span>
            </div>

            <div className="text-center">
              <div className="text-4xl font-bold tracking-wider text-yellow-400 md:text-5xl">
                {time || "--:--:--"}
              </div>

              <p className="mt-5 text-lg font-medium">
                {date || "Loading date..."}
              </p>

              <p className="mt-2 text-sm text-gray-500">
                Bangladesh Standard Time (UTC+6)
              </p>
            </div>

            <div className="mt-8 flex items-center justify-center gap-2 border-t border-white/10 pt-6 text-center text-sm text-gray-400">
              <span className="text-blue-400 medical-heartbeat">✚</span>
              Your attendance, made simple.
            </div>
          </div>
        </div>
      </section>

      {/* Portal Cards */}
      <section className="mx-auto max-w-6xl px-6 pb-20">

        <div className="mb-10 text-center">
          <h3 className="text-3xl font-bold">
            Access Your <span className="text-yellow-400">Portal</span>
          </h3>

          <p className="mt-3 text-gray-400">
            Select your portal to continue.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">

          {/* Employee */}
          <div
            id="employee"
            className="medical-card rounded-2xl border border-blue-500/20 bg-[#111B2D]/95 p-8"
          >
            <div className="medical-logo mb-6 h-14 w-14 rounded-2xl">
              <svg viewBox="0 0 48 48" width="34" height="34" fill="none">
                <circle cx="24" cy="16" r="8" stroke="white" strokeWidth="3" />
                <path
                  d="M9 41c1-9 7-14 15-14s14 5 15 14"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <h4 className="text-2xl font-bold">
              Employee Portal
            </h4>

            <p className="mt-3 leading-7 text-gray-400">
              Access your employee account and manage your daily
              attendance through workplace QR scanning.
            </p>

            <Link
              href="/employee/login"
              className="mt-7 block w-full rounded-xl bg-blue-600 py-4 text-center font-semibold transition hover:bg-blue-700"
            >
              Employee Login →
            </Link>

            <p className="mt-4 text-center text-sm text-gray-400">
              First time here?{" "}
              <Link
                href="/employee/register"
                className="font-semibold text-blue-400 hover:text-blue-300"
              >
                Register Now
              </Link>
            </p>
          </div>

          {/* Admin */}
          <div
            id="admin"
            className="medical-card rounded-2xl border border-yellow-500/20 bg-[#111B2D]/95 p-8"
          >
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-500/10 text-3xl medical-heartbeat">
              🛡️
            </div>

            <h4 className="text-2xl font-bold">
              Admin Portal
            </h4>

            <p className="mt-3 leading-7 text-gray-400">
              Manage employee information, workplace QR attendance
              and daily Present or Absent status.
            </p>

            <Link
              href="/admin/login"
              className="mt-7 block w-full rounded-xl border border-yellow-500/50 py-4 text-center font-semibold text-yellow-400 transition hover:bg-yellow-500/10"
            >
              Admin Login →
            </Link>
          </div>

        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 px-6 py-7 text-center">
        <p className="text-sm text-gray-500">
          © 2026 Iqbal Medico. All Rights Reserved.
        </p>
        <p className="mt-2 text-xs text-gray-600">
          Employee Attendance Management System
        </p>
      </footer>

    </main>
  );
}
