"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface UserProfile {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Name form
  const [name, setName] = useState("");
  const [nameLoading, setNameLoading] = useState(false);
  const [nameMsg, setNameMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Password form
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then(r => r.json())
      .then(data => {
        setProfile(data);
        setName(data.name);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleNameSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || name.trim() === profile?.name) return;
    setNameLoading(true);
    setNameMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (res.ok) {
        setProfile(data);
        setName(data.name);
        setNameMsg({ ok: true, text: "Есім сәтті сақталды" });
      } else {
        setNameMsg({ ok: false, text: data.error });
      }
    } finally {
      setNameLoading(false);
    }
  }

  async function handlePasswordSave(e: React.FormEvent) {
    e.preventDefault();
    if (!pwForm.current || !pwForm.next || !pwForm.confirm) return;
    if (pwForm.next !== pwForm.confirm) {
      setPwMsg({ ok: false, text: "Жаңа парольдер сәйкес келмейді" });
      return;
    }
    setPwLoading(true);
    setPwMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: pwForm.current, newPassword: pwForm.next }),
      });
      const data = await res.json();
      if (res.ok) {
        setPwForm({ current: "", next: "", confirm: "" });
        setPwMsg({ ok: true, text: "Пароль сәтті өзгертілді" });
      } else {
        setPwMsg({ ok: false, text: data.error });
      }
    } finally {
      setPwLoading(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-400">Жүктелуде...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4">
      <div className="max-w-md mx-auto space-y-5 pt-4">

        {/* Header */}
        <div className="flex items-center gap-3 pb-2">
          <Link href="/" className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-200 text-slate-500 text-lg transition-colors">
            ←
          </Link>
          <h1 className="text-xl font-bold text-slate-800">Профиль</h1>
        </div>

        {/* Info card */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-2xl font-bold text-blue-600">
              {profile?.name?.[0]?.toUpperCase() ?? "?"}
            </div>
            <div>
              <p className="font-semibold text-slate-800">{profile?.name}</p>
              <p className="text-sm text-slate-400">{profile?.email}</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Тіркелген: {profile ? new Date(profile.createdAt).toLocaleDateString("kk-KZ") : ""}
              </p>
            </div>
          </div>
        </div>

        {/* Edit name */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <h2 className="font-semibold text-slate-700 mb-4">Есімді өзгерту</h2>
          <form onSubmit={handleNameSave} className="space-y-3">
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1.5">Есім</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1.5">Email (өзгертуге болмайды)</label>
              <input
                type="email"
                value={profile?.email ?? ""}
                readOnly
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-400 bg-slate-50 outline-none cursor-not-allowed"
              />
            </div>
            {nameMsg && (
              <p className={`text-sm rounded-xl px-4 py-2.5 ${nameMsg.ok ? "text-green-700 bg-green-50" : "text-red-500 bg-red-50"}`}>
                {nameMsg.text}
              </p>
            )}
            <button
              type="submit"
              disabled={nameLoading || !name.trim() || name.trim() === profile?.name}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm transition-colors"
            >
              {nameLoading ? "Сақталуда..." : "Сақтау"}
            </button>
          </form>
        </div>

        {/* Change password */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <h2 className="font-semibold text-slate-700 mb-4">Парольді өзгерту</h2>
          <form onSubmit={handlePasswordSave} className="space-y-3">
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1.5">Ағымдағы пароль</label>
              <input
                type="password"
                value={pwForm.current}
                onChange={e => setPwForm(f => ({ ...f, current: e.target.value }))}
                placeholder="••••••"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1.5">Жаңа пароль</label>
              <input
                type="password"
                value={pwForm.next}
                onChange={e => setPwForm(f => ({ ...f, next: e.target.value }))}
                placeholder="••••••"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1.5">Жаңа парольді растау</label>
              <input
                type="password"
                value={pwForm.confirm}
                onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))}
                placeholder="••••••"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400"
                required
              />
            </div>
            {pwMsg && (
              <p className={`text-sm rounded-xl px-4 py-2.5 ${pwMsg.ok ? "text-green-700 bg-green-50" : "text-red-500 bg-red-50"}`}>
                {pwMsg.text}
              </p>
            )}
            <button
              type="submit"
              disabled={pwLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm transition-colors"
            >
              {pwLoading ? "Сақталуда..." : "Парольді өзгерту"}
            </button>
          </form>
        </div>

      </div>
    </main>
  );
}
