
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

type Employee = {
  id: string;
  full_name: string;
  user_id: string;
  mobile_number: string;
  approval_status: "pending" | "approved" | "rejected";
  created_at: string;
};

type Attendance = {
  employee_id: string;
  attendance_date: string;
  punch_in: string | null;
  punch_out: string | null;
  attendance_status: string;
};

type MonthlyRow = {
  employee: Employee;
  totalDays: number;
  present: number;
  incomplete: number;
  absent: number;
};

function MedicalLogo() {
  return (
    <div className="medical-logo medical-pulse flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl">
      <svg viewBox="0 0 48 48" width="40" height="40" fill="none">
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

function formatTime(value: string | null) {
  if (!value) return "Not recorded";

  return new Date(value).toLocaleTimeString("en-US", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-US", {
    timeZone: "Asia/Dhaka",
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getDaysInMonth(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);

  const leapYear =
    year % 400 === 0 || (year % 4 === 0 && year % 100 !== 0);

  const days = [
    31,
    leapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  return days[monthNumber - 1] || 0;
}

function dayNumber(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

function getDhakaDateFromTimestamp(value: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

export default function AdminDashboard() {
  const router = useRouter();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([]);
  const [monthlyRecords, setMonthlyRecords] = useState<Attendance[]>([]);

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [today, setToday] = useState("");

  const [loading, setLoading] = useState(true);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [monthlyLoading, setMonthlyLoading] = useState(false);

  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setMessage("");

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !sessionData.session) {
        router.replace("/admin/login");
        return;
      }

      const userId = sessionData.session.user.id;

      const { data: admin, error: adminError } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();

      if (adminError || !admin) {
        setMessage("Access denied. Admin account required.");
        return;
      }

      const { data, error } = await supabase
        .from("employees")
        .select(
          "id, full_name, user_id, mobile_number, approval_status, created_at"
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      setEmployees((data || []) as Employee[]);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Dashboard loading failed."
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadAttendance(date: string) {
    setAttendanceLoading(true);

    try {
      const { data, error } = await supabase
        .from("attendance")
        .select(
          "employee_id, attendance_date, punch_in, punch_out, attendance_status"
        )
        .eq("attendance_date", date);

      if (error) throw error;

      setAttendanceRecords((data || []) as Attendance[]);
    } catch (error) {
      setAttendanceRecords([]);
      setMessage(
        error instanceof Error
          ? error.message
          : "Attendance loading failed."
      );
    } finally {
      setAttendanceLoading(false);
    }
  }

  async function loadMonthlyAttendance(month: string) {
    if (!month) return;

    setMonthlyLoading(true);

    try {
      const startDate = `${month}-01`;
      const lastDay = getDaysInMonth(month);
      const currentMonth = today.slice(0, 7);

      const endDate =
        month === currentMonth
          ? today
          : `${month}-${String(lastDay).padStart(2, "0")}`;

      const { data, error } = await supabase
        .from("attendance")
        .select(
          "employee_id, attendance_date, punch_in, punch_out, attendance_status"
        )
        .gte("attendance_date", startDate)
        .lte("attendance_date", endDate);

      if (error) throw error;

      setMonthlyRecords((data || []) as Attendance[]);
    } catch (error) {
      setMonthlyRecords([]);
      setMessage(
        error instanceof Error
          ? error.message
          : "Monthly report loading failed."
      );
    } finally {
      setMonthlyLoading(false);
    }
  }

  async function refreshAll() {
    await loadDashboard();

    if (selectedDate) {
      await loadAttendance(selectedDate);
    }

    if (selectedMonth && today) {
      await loadMonthlyAttendance(selectedMonth);
    }
  }

  async function updateApproval(
    employeeId: string,
    status: "approved" | "rejected"
  ) {
    setUpdatingId(employeeId);
    setMessage("");

    const { error } = await supabase
      .from("employees")
      .update({ approval_status: status })
      .eq("id", employeeId);

    if (error) {
      setMessage(error.message);
    } else {
      await loadDashboard();

      setMessage(
        status === "approved"
          ? "Employee approved successfully."
          : "Employee rejected successfully."
      );
    }

    setUpdatingId("");
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/admin/login");
  }

  useEffect(() => {
    const currentDate = getDhakaDate();

    setToday(currentDate);
    setSelectedDate(currentDate);
    setSelectedMonth(currentDate.slice(0, 7));
  }, []);

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (selectedDate) {
      loadAttendance(selectedDate);
    }
  }, [selectedDate]);

  useEffect(() => {
    if (selectedMonth && today) {
      loadMonthlyAttendance(selectedMonth);
    }
  }, [selectedMonth, today]);

  const approvedEmployees = employees.filter(
    (employee) => employee.approval_status === "approved"
  );

  const pendingCount = employees.filter(
    (employee) => employee.approval_status === "pending"
  ).length;

  const approvedCount = approvedEmployees.length;

  const rejectedCount = employees.filter(
    (employee) => employee.approval_status === "rejected"
  ).length;

  const attendanceMap = new Map(
    attendanceRecords.map((record) => [record.employee_id, record])
  );

  const attendanceRows = approvedEmployees.map((employee) => {
    const record = attendanceMap.get(employee.id);

    const status = !record
      ? "Absent"
      : record.punch_in && record.punch_out
        ? "Present"
        : "Incomplete";

    return { employee, record, status };
  });

  const presentCount = attendanceRows.filter(
    (row) => row.status === "Present"
  ).length;

  const incompleteCount = attendanceRows.filter(
    (row) => row.status === "Incomplete"
  ).length;

  const absentCount = attendanceRows.filter(
    (row) => row.status === "Absent"
  ).length;

  const monthlyRows: MonthlyRow[] = approvedEmployees.map((employee) => {
    const monthStart = `${selectedMonth}-01`;
    const lastDay = getDaysInMonth(selectedMonth);

    const monthEnd =
      selectedMonth === today.slice(0, 7)
        ? today
        : `${selectedMonth}-${String(lastDay).padStart(2, "0")}`;

    const employeeStart = getDhakaDateFromTimestamp(employee.created_at);

    const startDate =
      employeeStart > monthStart ? employeeStart : monthStart;

    const totalDays =
      startDate > monthEnd
        ? 0
        : dayNumber(monthEnd) - dayNumber(startDate) + 1;

    const employeeRecords = monthlyRecords.filter(
      (record) =>
        record.employee_id === employee.id &&
        record.attendance_date >= startDate &&
        record.attendance_date <= monthEnd
    );

    const present = employeeRecords.filter(
      (record) => record.punch_in && record.punch_out
    ).length;

    const incomplete = employeeRecords.filter(
      (record) => Boolean(record.punch_in) !== Boolean(record.punch_out)
    ).length;

    const absent = Math.max(0, totalDays - present - incomplete);

    return {
      employee,
      totalDays,
      present,
      incomplete,
      absent,
    };
  });

  const monthlyTotalDays = monthlyRows.reduce(
    (sum, row) => sum + row.totalDays,
    0
  );

  const monthlyPresent = monthlyRows.reduce(
    (sum, row) => sum + row.present,
    0
  );

  const monthlyIncomplete = monthlyRows.reduce(
    (sum, row) => sum + row.incomplete,
    0
  );

  const monthlyAbsent = monthlyRows.reduce(
    (sum, row) => sum + row.absent,
    0
  );

  function statusStyle(status: string) {
    if (status === "Present") {
      return "bg-green-500/10 text-green-400 border border-green-500/20";
    }

    if (status === "Incomplete") {
      return "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20";
    }

    return "bg-red-500/10 text-red-400 border border-red-500/20";
  }

  function downloadMonthlyPDF() {
    window.print();
  }

  return (
    <main className="min-h-screen px-4 py-8 text-white md:px-8 md:py-10">
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }

          #monthly-report,
          #monthly-report * {
            visibility: visible !important;
          }

          #monthly-report {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: white !important;
            color: black !important;
            padding: 20px !important;
          }

          #monthly-report table {
            width: 100% !important;
            border-collapse: collapse !important;
          }

          #monthly-report th,
          #monthly-report td {
            border: 1px solid #999 !important;
            color: black !important;
            padding: 9px !important;
          }

          #monthly-report h2,
          #monthly-report p,
          #monthly-report span {
            color: black !important;
          }

          #monthly-report .report-summary {
            border: 1px solid #999 !important;
            background: white !important;
            color: black !important;
          }

          @page {
            size: landscape;
            margin: 12mm;
          }
        }
      `}</style>

      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <header className="medical-card mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-500/20 bg-[#111a2b]/95 p-5">
          <div className="flex items-center gap-4">
            <MedicalLogo />

            <div>
              <h1 className="text-2xl font-bold tracking-wide md:text-3xl">
                IQBAL <span className="text-yellow-400">MEDICO</span>
              </h1>

              <p className="mt-1 text-sm text-gray-400">
                Administration Dashboard
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={refreshAll}
              disabled={loading || attendanceLoading || monthlyLoading}
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold transition hover:bg-blue-700 disabled:opacity-50"
            >
              ↻ Refresh
            </button>

            <button
              onClick={logout}
              className="rounded-xl border border-red-500/40 px-5 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/10"
            >
              Logout →
            </button>
          </div>
        </header>

        {/* Employee Management */}
        <div className="mb-5 flex items-center gap-3">
          <span className="medical-heartbeat text-2xl text-blue-400">✚</span>
          <h2 className="text-2xl font-semibold text-blue-300">
            Employee Management
          </h2>
        </div>

        {/* Summary Cards */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="medical-card medical-glow rounded-2xl border border-blue-500/20 bg-[#111a2b]/95 p-5">
            <p className="text-sm text-gray-400">Total Employees</p>
            <p className="mt-3 text-4xl font-bold text-blue-400">
              {employees.length}
            </p>
            <p className="mt-2 text-xs text-gray-500">Registered employees</p>
          </div>

          <div className="medical-card rounded-2xl border border-yellow-500/20 bg-[#111a2b]/95 p-5">
            <p className="text-sm text-gray-400">Pending Requests</p>
            <p className="mt-3 text-4xl font-bold text-yellow-400">
              {pendingCount}
            </p>
            <p className="mt-2 text-xs text-gray-500">Awaiting approval</p>
          </div>

          <div className="medical-card rounded-2xl border border-green-500/20 bg-[#111a2b]/95 p-5">
            <p className="text-sm text-gray-400">Approved Employees</p>
            <p className="mt-3 text-4xl font-bold text-green-400">
              {approvedCount}
            </p>
            <p className="mt-2 text-xs text-gray-500">Active accounts</p>
          </div>

          <div className="medical-card rounded-2xl border border-red-500/20 bg-[#111a2b]/95 p-5">
            <p className="text-sm text-gray-400">Rejected Requests</p>
            <p className="mt-3 text-4xl font-bold text-red-400">
              {rejectedCount}
            </p>
            <p className="mt-2 text-xs text-gray-500">Rejected accounts</p>
          </div>
        </div>

        {/* Employee Registrations */}
        <section className="medical-card mb-10 rounded-2xl border border-blue-500/20 bg-[#111a2b]/95 p-5 md:p-6">
          <h3 className="mb-5 flex items-center gap-2 text-xl font-semibold text-blue-300">
            <span>✚</span> Employee Registrations
          </h3>

          {loading ? (
            <p className="py-8 text-center text-blue-300">
              Loading employees...
            </p>
          ) : employees.length === 0 ? (
            <p className="py-8 text-center text-gray-400">
              No employee registrations found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-gray-700 text-gray-400">
                  <tr>
                    <th className="p-3">Full Name</th>
                    <th className="p-3">User ID</th>
                    <th className="p-3">Mobile</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {employees.map((employee) => (
                    <tr
                      key={employee.id}
                      className="border-b border-gray-800 transition hover:bg-blue-500/5"
                    >
                      <td className="p-3 font-medium">
                        {employee.full_name}
                      </td>

                      <td className="p-3">{employee.user_id}</td>

                      <td className="p-3">{employee.mobile_number}</td>

                      <td className="p-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs ${
                            employee.approval_status === "approved"
                              ? "bg-green-500/10 text-green-400"
                              : employee.approval_status === "rejected"
                                ? "bg-red-500/10 text-red-400"
                                : "bg-yellow-500/10 text-yellow-400"
                          }`}
                        >
                          {employee.approval_status.toUpperCase()}
                        </span>
                      </td>

                      <td className="p-3">
                        {employee.approval_status === "pending" ? (
                          <div className="flex gap-2">
                            <button
                              disabled={updatingId === employee.id}
                              onClick={() =>
                                updateApproval(employee.id, "approved")
                              }
                              className="rounded-lg bg-green-700 px-3 py-2 text-xs font-semibold transition hover:bg-green-600 disabled:opacity-50"
                            >
                              {updatingId === employee.id
                                ? "Updating..."
                                : "Approve"}
                            </button>

                            <button
                              disabled={updatingId === employee.id}
                              onClick={() =>
                                updateApproval(employee.id, "rejected")
                              }
                              className="rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold transition hover:bg-red-600 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-gray-500">Completed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Daily Attendance */}
        <section className="medical-card mb-10 rounded-2xl border border-blue-500/20 bg-[#111a2b]/95 p-5 md:p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-2xl font-semibold text-blue-300">
                <span>✚</span> Attendance Management
              </h2>

              <p className="mt-1 text-sm text-gray-400">
                Daily employee attendance records
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-400">
                Select Attendance Date
              </label>

              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                max={today || undefined}
                className="rounded-xl border border-blue-900 bg-[#080d18] p-3 text-white outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {selectedDate && (
            <p className="mb-5 text-sm text-gray-400">
              Selected Date: {formatDate(selectedDate)}
            </p>
          )}

          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <div className="medical-card rounded-xl border border-green-500/20 bg-[#080d18] p-5">
              <p className="text-sm text-gray-400">Present</p>
              <p className="mt-2 text-3xl font-bold text-green-400">
                {presentCount}
              </p>
            </div>

            <div className="medical-card rounded-xl border border-yellow-500/20 bg-[#080d18] p-5">
              <p className="text-sm text-gray-400">Incomplete</p>
              <p className="mt-2 text-3xl font-bold text-yellow-400">
                {incompleteCount}
              </p>
            </div>

            <div className="medical-card rounded-xl border border-red-500/20 bg-[#080d18] p-5">
              <p className="text-sm text-gray-400">Absent</p>
              <p className="mt-2 text-3xl font-bold text-red-400">
                {absentCount}
              </p>
            </div>
          </div>

          {attendanceLoading || !selectedDate ? (
            <p className="py-8 text-center text-blue-300">
              Loading attendance...
            </p>
          ) : approvedEmployees.length === 0 ? (
            <p className="py-8 text-center text-gray-400">
              No approved employees found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="border-b border-gray-700 text-gray-400">
                  <tr>
                    <th className="p-3">Employee Name</th>
                    <th className="p-3">User ID</th>
                    <th className="p-3">Punch In</th>
                    <th className="p-3">Punch Out</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {attendanceRows.map(({ employee, record, status }) => (
                    <tr
                      key={employee.id}
                      className="border-b border-gray-800 transition hover:bg-blue-500/5"
                    >
                      <td className="p-3 font-medium">
                        {employee.full_name}
                      </td>

                      <td className="p-3">{employee.user_id}</td>

                      <td className="p-3 text-green-400">
                        {formatTime(record?.punch_in ?? null)}
                      </td>

                      <td className="p-3 text-yellow-400">
                        {formatTime(record?.punch_out ?? null)}
                      </td>

                      <td className="p-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs ${statusStyle(status)}`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Monthly Attendance Reports */}
        <section className="medical-card rounded-2xl border border-blue-500/20 bg-[#111a2b]/95 p-5 md:p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-2xl font-semibold text-blue-300">
                <span>✚</span> Monthly Attendance Reports
              </h2>

              <p className="mt-1 text-sm text-gray-400">
                Monthly employee attendance summary
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="mb-2 block text-sm text-gray-400">
                  Select Month
                </label>

                <input
                  type="month"
                  value={selectedMonth}
                  max={today ? today.slice(0, 7) : undefined}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="rounded-xl border border-blue-900 bg-[#080d18] p-3 text-white outline-none focus:border-blue-500"
                />
              </div>

              <button
                onClick={downloadMonthlyPDF}
                disabled={monthlyLoading || !selectedMonth}
                className="rounded-xl bg-green-700 px-4 py-3 font-semibold transition hover:bg-green-600 disabled:opacity-50"
              >
                Print / Save PDF
              </button>
            </div>
          </div>

          {selectedMonth && (
            <div id="monthly-report" className="rounded-xl bg-[#080d18] p-4 md:p-5">
              <div className="mb-6">
                <div className="flex items-center gap-3">
                  <MedicalLogo />

                  <div>
                    <h2 className="text-2xl font-bold text-blue-300">
                      Iqbal Medico
                    </h2>

                    <p className="text-sm text-gray-400">
                      Monthly Attendance Report
                    </p>
                  </div>
                </div>

                <p className="mt-4 font-semibold">
                  {new Intl.DateTimeFormat("en-US", {
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC",
                  }).format(new Date(`${selectedMonth}-01T00:00:00Z`))}
                </p>
              </div>

              {monthlyLoading ? (
                <p className="py-8 text-center text-blue-300">
                  Loading monthly report...
                </p>
              ) : (
                <>
                  <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="report-summary rounded-xl border border-blue-500/20 bg-[#111a2b] p-4">
                      <p className="text-sm text-gray-400">
                        Total Employee Days
                      </p>
                      <p className="mt-2 text-2xl font-bold">
                        {monthlyTotalDays}
                      </p>
                    </div>

                    <div className="report-summary rounded-xl border border-green-500/20 bg-[#111a2b] p-4">
                      <p className="text-sm text-gray-400">Present</p>
                      <p className="mt-2 text-2xl font-bold text-green-400">
                        {monthlyPresent}
                      </p>
                    </div>

                    <div className="report-summary rounded-xl border border-yellow-500/20 bg-[#111a2b] p-4">
                      <p className="text-sm text-gray-400">Incomplete</p>
                      <p className="mt-2 text-2xl font-bold text-yellow-400">
                        {monthlyIncomplete}
                      </p>
                    </div>

                    <div className="report-summary rounded-xl border border-red-500/20 bg-[#111a2b] p-4">
                      <p className="text-sm text-gray-400">Absent</p>
                      <p className="mt-2 text-2xl font-bold text-red-400">
                        {monthlyAbsent}
                      </p>
                    </div>
                  </div>

                  {approvedEmployees.length === 0 ? (
                    <p className="py-8 text-center text-gray-400">
                      No approved employees found.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[750px] text-left text-sm">
                        <thead className="border-b border-gray-700 text-gray-400">
                          <tr>
                            <th className="p-3">Employee Name</th>
                            <th className="p-3">User ID</th>
                            <th className="p-3">Total Days</th>
                            <th className="p-3">Present</th>
                            <th className="p-3">Incomplete</th>
                            <th className="p-3">Absent</th>
                          </tr>
                        </thead>

                        <tbody>
                          {monthlyRows.map((row) => (
                            <tr
                              key={row.employee.id}
                              className="border-b border-gray-800"
                            >
                              <td className="p-3 font-medium">
                                {row.employee.full_name}
                              </td>

                              <td className="p-3">
                                {row.employee.user_id}
                              </td>

                              <td className="p-3">{row.totalDays}</td>

                              <td className="p-3 font-semibold text-green-400">
                                {row.present}
                              </td>

                              <td className="p-3 font-semibold text-yellow-400">
                                {row.incomplete}
                              </td>

                              <td className="p-3 font-semibold text-red-400">
                                {row.absent}
                              </td>
                            </tr>
                          ))}
                        </tbody>

                        <tfoot className="border-t-2 border-gray-600 font-bold">
                          <tr>
                            <td className="p-3" colSpan={2}>
                              Total
                            </td>

                            <td className="p-3">{monthlyTotalDays}</td>

                            <td className="p-3 text-green-400">
                              {monthlyPresent}
                            </td>

                            <td className="p-3 text-yellow-400">
                              {monthlyIncomplete}
                            </td>

                            <td className="p-3 text-red-400">
                              {monthlyAbsent}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}

                  <p className="mt-5 text-xs text-gray-500">
                    Generated by Iqbal Medico Attendance Management System.
                  </p>
                </>
              )}
            </div>
          )}
        </section>

        {message && (
          <p className="mt-5 break-words rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-4 text-sm text-yellow-300">
            {message}
          </p>
        )}

        <footer className="mt-8 text-center text-xs text-gray-500">
          © 2026 Iqbal Medico. All rights reserved.
        </footer>

      </div>
    </main>
  );
}
