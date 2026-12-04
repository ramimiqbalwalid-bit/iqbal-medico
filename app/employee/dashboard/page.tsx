
"use client";

import { useEffect, useRef, useState } from "react";
import type { Html5Qrcode as Html5QrcodeType } from "html5-qrcode";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

const QR_CODE = "IQBAL-MEDICO-WORKPLACE-2026";

type Employee = {
  id: string;
  full_name: string;
  user_id: string;
  mobile_number: string;
  approval_status: string;
};

type Attendance = {
  id: string;
  attendance_date: string;
  punch_in: string | null;
  punch_out: string | null;
  attendance_status: string;
};

function MedicalLogo() {
  return (
    <div className="medical-logo medical-pulse flex h-12 w-12 shrink-0 items-center justify-center rounded-xl">
      <svg viewBox="0 0 48 48" width="34" height="34" fill="none">
        <path
          d="M19 7h10v12h12v10H29v12H19V29H7V19h12V7Z"
          fill="white"
        />
      </svg>
    </div>
  );
}

function getDhakaDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

function getPreviousDhakaDate() {
  const [year, month, day] = getDhakaDate().split("-").map(Number);

  const previous = new Date(Date.UTC(year, month - 1, day - 1));

  return [
    previous.getUTCFullYear(),
    String(previous.getUTCMonth() + 1).padStart(2, "0"),
    String(previous.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function getDhakaMinutes() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const hour = Number(
    parts.find((part) => part.type === "hour")?.value ?? 0
  );

  const minute = Number(
    parts.find((part) => part.type === "minute")?.value ?? 0
  );

  return hour * 60 + minute;
}

function formatTime(value: string | null) {
  if (!value) return "Not recorded";

  return new Date(value).toLocaleTimeString("en-US", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatAttendanceDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, day, 12)).toLocaleDateString(
    "en-US",
    {
      timeZone: "Asia/Dhaka",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );
}

export default function EmployeeDashboard() {
  const router = useRouter();

  const scannerRef = useRef<Html5QrcodeType | null>(null);
  const scanLockedRef = useRef(false);

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [attendance, setAttendance] = useState<Attendance | null>(null);

  const [loading, setLoading] = useState(true);
  const [clock, setClock] = useState("");
  const [date, setDate] = useState("");

  const [isScanning, setIsScanning] = useState(false);
  const [scanLoading, setScanLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function updateClock() {
    const now = new Date();

    setClock(
      now.toLocaleTimeString("en-US", {
        timeZone: "Asia/Dhaka",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      })
    );

    setDate(
      now.toLocaleDateString("en-US", {
        timeZone: "Asia/Dhaka",
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
  }

  async function loadAttendance(
    employeeId: string,
    preferredDate?: string
  ) {
    const today = getDhakaDate();
    const yesterday = getPreviousDhakaDate();
    const currentMinutes = getDhakaMinutes();

    // Find the latest unfinished attendance session.
    const { data: unfinished, error: unfinishedError } = await supabase
      .from("attendance")
      .select("*")
      .eq("employee_id", employeeId)
      .is("punch_out", null)
      .order("attendance_date", { ascending: false })
      .order("punch_in", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (unfinishedError) throw unfinishedError;

    if (unfinished) {
      const isTodaySession =
        unfinished.attendance_date === today;

      const isYesterdaySessionWithinGracePeriod =
        unfinished.attendance_date === yesterday &&
        currentMinutes <= 120;

      if (
        isTodaySession ||
        isYesterdaySessionWithinGracePeriod
      ) {
        setAttendance(unfinished as Attendance);
        return;
      }
    }

    // Old unfinished sessions are no longer active.
    // Show today's record instead.
    const targetDate = preferredDate || today;

    const { data, error: attendanceError } = await supabase
      .from("attendance")
      .select("*")
      .eq("employee_id", employeeId)
      .eq("attendance_date", targetDate)
      .maybeSingle();

    if (attendanceError) throw attendanceError;

    setAttendance(data as Attendance | null);
  }

  async function stopScanner() {
    const scanner = scannerRef.current;

    if (scanner) {
      try {
        if (scanner.isScanning) {
          await scanner.stop();
        }

        scanner.clear();
      } catch {
        // Scanner may already be stopped.
      }

      scannerRef.current = null;
    }

    setIsScanning(false);
  }

  async function startScanner() {
    setError("");
    setMessage("");

    try {
      if (scannerRef.current) {
        await stopScanner();
      }

      setIsScanning(true);

      await new Promise((resolve) => setTimeout(resolve, 200));

      const { Html5Qrcode } = await import("html5-qrcode");

      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        async (decodedText) => {
          if (scanLockedRef.current) return;

          if (decodedText !== QR_CODE) {
            setMessage("Invalid QR Code. Please scan the workplace QR.");
            return;
          }

          scanLockedRef.current = true;
          setScanLoading(true);

          await stopScanner();

          try {
            const { data, error } = await supabase.rpc(
              "mark_attendance_with_qr",
              { qr_code: decodedText }
            );

            if (error) throw error;

            setMessage(
              data?.message || "Attendance recorded successfully!"
            );

            if (employee) {
              await loadAttendance(
                employee.id,
                data?.attendance_date
              );
            }
          } catch (err) {
            setError(
              err instanceof Error
                ? err.message
                : "Attendance could not be recorded."
            );
          } finally {
            setScanLoading(false);
            scanLockedRef.current = false;
          }
        },
        () => {
          // Ignore normal QR detection misses.
        }
      );
    } catch (err) {
      await stopScanner();

      setError(
        err instanceof Error
          ? err.message
          : "Could not start camera. Please allow camera access."
      );
    }
  }

  async function handleLogout() {
    await stopScanner();
    await supabase.auth.signOut();
    router.replace("/employee/login");
  }

  // Load employee and initial attendance.
  useEffect(() => {
    updateClock();

    const timer = setInterval(updateClock, 1000);

    async function loadDashboard() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          router.replace("/employee/login");
          return;
        }

        const { data: employeeData, error: employeeError } =
          await supabase
            .from("employees")
            .select("*")
            .eq("id", user.id)
            .maybeSingle();

        if (employeeError) throw employeeError;

        if (!employeeData) {
          throw new Error("Employee profile not found.");
        }

        if (employeeData.approval_status !== "approved") {
          await supabase.auth.signOut();
          router.replace("/employee/login");
          return;
        }

        setEmployee(employeeData as Employee);

        await loadAttendance(user.id);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Dashboard could not be loaded."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      clearInterval(timer);

      const scanner = scannerRef.current;

      if (scanner?.isScanning) {
        void scanner.stop().catch(() => {});
      }
    };
  }, [router]);

  // Recheck attendance every minute.
  // This automatically closes the old session display after 2 AM.
  useEffect(() => {
    if (!employee?.id) return;

    const refreshTimer = setInterval(async () => {
      try {
        await loadAttendance(employee.id);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Attendance refresh failed."
        );
      }
    }, 60000);

    return () => clearInterval(refreshTimer);
  }, [employee?.id]);

  const attendanceStatus = attendance
    ? attendance.punch_out
      ? "Present"
      : "Incomplete"
    : "Absent";

  const statusColor =
    attendanceStatus === "Present"
      ? "text-green-400"
      : attendanceStatus === "Incomplete"
        ? "text-yellow-400"
        : "text-red-400";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 text-white">
        <div className="text-center">
          <MedicalLogo />
          <p className="mt-4 text-lg text-blue-400">
            Loading Dashboard...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-8 text-white">
      <div className="mx-auto max-w-4xl">

        {/* Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <MedicalLogo />

            <div>
              <h1 className="text-2xl font-bold tracking-wide">
                IQBAL <span className="text-yellow-400">MEDICO</span>
              </h1>
              <p className="mt-1 text-sm text-gray-400">
                Employee Dashboard
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="rounded-xl border border-red-500/40 px-5 py-3 text-sm text-red-400 transition hover:bg-red-500/10"
          >
            Logout →
          </button>
        </header>

        {/* Bangladesh Clock */}
        <section className="medical-card medical-glow mb-6 rounded-2xl border border-blue-500/20 bg-[#111a2b]/95 p-6 text-center">
          <div className="mb-3 flex items-center justify-center gap-2">
            <span className="medical-heartbeat text-blue-400">✚</span>
            <p className="text-sm text-gray-400">
              Bangladesh Standard Time
            </p>
          </div>

          <h2 className="text-4xl font-bold text-blue-400">
            {clock}
          </h2>

          <p className="mt-2 text-gray-300">{date}</p>

          <p className="mt-2 text-xs text-gray-500">
            Asia/Dhaka (UTC+6)
          </p>
        </section>

        {/* Employee Information */}
        <section className="medical-card mb-6 rounded-2xl border border-blue-500/20 bg-[#111a2b]/95 p-6">
          <h2 className="mb-5 flex items-center gap-2 text-xl font-semibold text-blue-300">
            <span>✚</span> Employee Information
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-sm text-gray-400">Full Name</p>
              <p className="font-medium">{employee?.full_name}</p>
            </div>

            <div>
              <p className="text-sm text-gray-400">User ID</p>
              <p className="font-medium">{employee?.user_id}</p>
            </div>

            <div>
              <p className="text-sm text-gray-400">Mobile Number</p>
              <p className="font-medium">{employee?.mobile_number}</p>
            </div>

            <div>
              <p className="text-sm text-gray-400">Account Status</p>
              <p className="font-medium text-green-400">
                ● Approved
              </p>
            </div>
          </div>
        </section>

        {/* Attendance Session */}
        <section className="medical-card mb-6 rounded-2xl border border-blue-500/20 bg-[#111a2b]/95 p-6">
          <h2 className="mb-5 flex items-center gap-2 text-xl font-semibold text-blue-300">
            <span>✚</span> Attendance Session
          </h2>

          {attendance && (
            <div className="mb-5">
              <p className="text-sm text-gray-400">
                Attendance Date
              </p>
              <p className="mt-1 font-medium text-white">
                {formatAttendanceDate(attendance.attendance_date)}
              </p>
            </div>
          )}

          <div className="mb-5">
            <p className="text-sm text-gray-400">Attendance Status</p>
            <p className={`mt-1 text-2xl font-bold ${statusColor}`}>
              {attendanceStatus}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-green-500/10 bg-[#080d18] p-4">
              <p className="text-sm text-gray-400">Punch In</p>
              <p className="mt-2 text-xl font-semibold text-green-400">
                {formatTime(attendance?.punch_in ?? null)}
              </p>
            </div>

            <div className="rounded-xl border border-yellow-500/10 bg-[#080d18] p-4">
              <p className="text-sm text-gray-400">Punch Out</p>
              <p className="mt-2 text-xl font-semibold text-yellow-400">
                {formatTime(attendance?.punch_out ?? null)}
              </p>
            </div>
          </div>

          {attendanceStatus === "Incomplete" &&
            attendance?.attendance_date === getPreviousDhakaDate() && (
              <p className="mt-4 text-sm text-yellow-400">
                Previous day's Punch Out is available until 2:00 AM (Bangladesh time).
              </p>
            )}
        </section>

        {/* QR Scanner */}
        <section className="medical-card rounded-2xl border border-blue-500/20 bg-[#111a2b]/95 p-6">
          <h2 className="mb-2 flex items-center gap-2 text-xl font-semibold text-blue-300">
            <span className="medical-heartbeat">✚</span>
            QR Attendance Scanner
          </h2>

          <p className="mb-5 text-sm leading-6 text-gray-400">
            Scan the official Iqbal Medico workplace QR code
            to record your attendance.
          </p>

          {attendanceStatus === "Present" ? (
            <div className="rounded-xl border border-green-500/20 bg-green-500/10 p-5 text-center">
              <p className="font-semibold text-green-400">
                Your attendance session is complete.
              </p>
            </div>
          ) : (
            <>
              <div
                id="qr-reader"
                className={
                  isScanning
                    ? "mb-5 overflow-hidden rounded-xl bg-white p-2"
                    : "hidden"
                }
              />

              {!isScanning && (
                <button
                  onClick={startScanner}
                  disabled={scanLoading}
                  className="w-full rounded-xl bg-blue-600 px-5 py-4 font-semibold transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {attendance?.punch_in
                    ? "Scan QR Code - Punch Out"
                    : "Start QR Scanner - Punch In"}
                </button>
              )}

              {isScanning && (
                <button
                  onClick={stopScanner}
                  className="w-full rounded-xl border border-red-500 px-5 py-3 font-semibold text-red-400 transition hover:bg-red-500/10"
                >
                  Stop Scanner
                </button>
              )}

              {scanLoading && (
                <p className="mt-4 text-center text-blue-300">
                  Recording attendance...
                </p>
              )}
            </>
          )}

          {message && (
            <p className="mt-4 rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-center text-sm text-green-400">
              {message}
            </p>
          )}

          {error && (
            <p className="mt-4 break-words rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-center text-sm text-red-400">
              {error}
            </p>
          )}
        </section>

        <footer className="mt-8 text-center text-xs text-gray-500">
          © 2026 Iqbal Medico. All rights reserved.
        </footer>

      </div>
    </main>
  );
}
