"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/verify?email=${encodeURIComponent(data.email)}`);
      } else {
        const text = await res.text();
        const data = text ? JSON.parse(text) : {};
        setError(data.error || "Тіркелу кезінде қате орын алды");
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
          <p className="text-slate-500 text-sm mt-1">Тіркелу</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1.5">Аты-жөні</label>
              <input
                type="text"
                name="name"
                autoComplete="name"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="Арман Сейткали"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1.5">Email</label>
              <input
                type="email"
                name="email"
                autoComplete="email"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="email@example.com"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1.5">Пароль</label>
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder="Кемінде 6 таңба"
                minLength={6}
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
              {loading ? "Тіркелуде..." : "Тіркелу"}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-4">
            Аккаунт бар ма?{" "}
            <Link href="/login" className="text-blue-600 hover:underline font-medium">
              Кіру
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
