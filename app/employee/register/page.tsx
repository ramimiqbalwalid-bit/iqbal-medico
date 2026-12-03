
"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { createEmployeeEmail } from "@/lib/auth";

export default function EmployeeRegister() {
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const normalizedId = userId.trim().toLowerCase();
      const email = createEmployeeEmail(normalizedId);

      if (password.length < 8) {
        throw new Error("Password must be at least 8 characters.");
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) throw error;
      if (!data.user) throw new Error("Account creation failed.");

      if (!data.session) {
        throw new Error(
          "Registration session unavailable. Please check Supabase email confirmation settings."
        );
      }

      const { error: profileError } = await supabase
        .from("employees")
        .insert({
          id: data.user.id,
          full_name: fullName.trim(),
          mobile_number: mobile.trim(),
          user_id: normalizedId,
          login_email: email,
          approval_status: "pending",
        });

      if (profileError) throw profileError;

      setMessage(
        "Registration successful! Please wait for Admin approval."
      );

      setFullName("");
      setMobile("");
      setUserId("");
      setPassword("");
    } catch (error: unknown) {
  console.error("Registration Error:", error);

  let errorMessage = "Unknown registration error";

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error
  ) {
    errorMessage = String(error.message);
  }

  setMessage(errorMessage);
}
  }

  return (
    <main className="min-h-screen bg-[#080d18] px-5 py-12 text-white">
      <div className="mx-auto max-w-md rounded-2xl border border-blue-900 bg-[#111a2b] p-8">
        <h1 className="mb-2 text-3xl font-bold text-blue-400">
          Iqbal Medico
        </h1>

        <h2 className="mb-2 text-xl font-semibold">
          Employee Registration
        </h2>

        <p className="mb-6 text-sm text-gray-400">
          Create your employee account
        </p>

        <form onSubmit={handleRegister} className="space-y-4">
          <input
            className="w-full rounded-lg border border-gray-700 bg-[#080d18] p-3"
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />

          <input
            className="w-full rounded-lg border border-gray-700 bg-[#080d18] p-3"
            placeholder="Mobile Number"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            required
          />

          <input
            className="w-full rounded-lg border border-gray-700 bg-[#080d18] p-3"
            placeholder="Choose User ID"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            minLength={4}
            maxLength={20}
            required
          />

          <input
            className="w-full rounded-lg border border-gray-700 bg-[#080d18] p-3"
            type="password"
            placeholder="Create Password (minimum 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Registering..." : "Register"}
          </button>
        </form>

        {message && (
          <p className="mt-5 break-words text-sm text-yellow-300">
            {message}
          </p>
        )}
      </div>
    </main>
  );
}
