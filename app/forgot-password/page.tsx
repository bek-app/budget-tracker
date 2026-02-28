"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setSent(true);
      } else {
        setError(data.error);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-800">Бюджет трекер</h1>
          <p className="text-slate-500 text-sm mt-1">Парольді қалпына келтіру</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          {sent ? (
            <div className="text-center space-y-4">
              <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto text-2xl">
                ✓
              </div>
              <p className="text-slate-700 font-medium">Хат жіберілді!</p>
              <p className="text-sm text-slate-500">
                <span className="font-medium text-slate-700">{email}</span> поштасына парольді қалпына келтіру сілтемесі жіберілді. Спам қалтасын да тексеріңіз.
              </p>
              <Link href="/login" className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-xl text-sm transition-colors">
                Кіру бетіне оралу
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm text-slate-500 mb-2">
                Email мекенжайыңызды енгізіңіз, парольді қалпына келтіру сілтемесі жіберіледі.
              </p>
              <div>
                <label className="text-sm font-medium text-slate-600 block mb-1.5">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="email@example.com"
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400"
                  required
                />
              </div>

              {error && (
                <p className="text-red-500 text-sm bg-red-50 rounded-xl px-4 py-2.5">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm transition-colors"
              >
                {loading ? "Жіберілуде..." : "Сілтеме жіберу"}
              </button>

              <p className="text-center text-sm text-slate-500">
                <Link href="/login" className="text-blue-600 hover:underline font-medium">
                  Кіру бетіне оралу
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
