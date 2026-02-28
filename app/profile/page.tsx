"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";

function EyeIcon({ open }: { open: boolean }) {
  if (open) return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <path d="M10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />
      <path fillRule="evenodd" d="M.664 10.59a1.651 1.651 0 010-1.186A10.004 10.004 0 0110 3c4.257 0 7.893 2.66 9.336 6.41.147.381.146.804 0 1.186A10.004 10.004 0 0110 17c-4.257 0-7.893-2.66-9.336-6.41z" clipRule="evenodd" />
    </svg>
  );
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <path fillRule="evenodd" d="M3.28 2.22a.75.75 0 00-1.06 1.06l14.5 14.5a.75.75 0 101.06-1.06l-1.745-1.745a10.029 10.029 0 003.3-4.38 1.651 1.651 0 000-1.185A10.004 10.004 0 009.999 3a9.956 9.956 0 00-4.744 1.194L3.28 2.22zM7.752 6.69l1.092 1.092a2.5 2.5 0 013.374 3.373l1.091 1.092a4 4 0 00-5.557-5.557z" clipRule="evenodd" />
      <path d="M10.748 13.93l2.523 2.523a10.003 10.003 0 01-3.27.547c-4.258 0-7.894-2.66-9.337-6.41a1.651 1.651 0 010-1.186A10.007 10.007 0 012.839 6.02L6.07 9.252a4 4 0 004.678 4.678z" />
    </svg>
  );
}

interface UserProfile {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const { update } = useSession();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Name form
  const [name, setName] = useState("");
  const [nameLoading, setNameLoading] = useState(false);
  const [nameMsg, setNameMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Password form
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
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
        await update({ name: data.name });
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
              <div className="relative">
                <input
                  type={showCurrent ? "text" : "password"}
                  value={pwForm.current}
                  onChange={e => setPwForm(f => ({ ...f, current: e.target.value }))}
                  placeholder="••••••"
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 pr-10 text-sm text-slate-800 outline-none focus:border-blue-400"
                  required
                />
                <button type="button" onClick={() => setShowCurrent(v => !v)} tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                  <EyeIcon open={showCurrent} />
                </button>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1.5">Жаңа пароль</label>
              <div className="relative">
                <input
                  type={showNext ? "text" : "password"}
                  value={pwForm.next}
                  onChange={e => setPwForm(f => ({ ...f, next: e.target.value }))}
                  placeholder="••••••"
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 pr-10 text-sm text-slate-800 outline-none focus:border-blue-400"
                  required
                />
                <button type="button" onClick={() => setShowNext(v => !v)} tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                  <EyeIcon open={showNext} />
                </button>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1.5">Жаңа парольді растау</label>
              <div className="relative">
                <input
                  type={showNext ? "text" : "password"}
                  value={pwForm.confirm}
                  onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))}
                  placeholder="••••••"
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 pr-10 text-sm text-slate-800 outline-none focus:border-blue-400"
                  required
                />
                <button type="button" onClick={() => setShowNext(v => !v)} tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                  <EyeIcon open={showNext} />
                </button>
              </div>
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
