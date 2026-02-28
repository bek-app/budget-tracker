"use client";

import { useState, useRef, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function VerifyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";

  const [codes, setCodes] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  function handleChange(i: number, val: string) {
    const digit = val.replace(/\D/g, "").slice(-1);
    const next = [...codes];
    next[i] = digit;
    setCodes(next);
    if (digit && i < 5) inputs.current[i + 1]?.focus();
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !codes[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (text.length === 6) {
      setCodes(text.split(""));
      inputs.current[5]?.focus();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const code = codes.join("");
    if (code.length < 6) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push("/login?verified=1");
      } else {
        setError(data.error);
        setCodes(["", "", "", "", "", ""]);
        inputs.current[0]?.focus();
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setResending(true);
    setResent(false);
    setError("");
    try {
      const res = await fetch(`/api/verify?email=${encodeURIComponent(email)}`);
      if (res.ok) setResent(true);
      else { const d = await res.json(); setError(d.error); }
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-800">Email растау</h1>
          <p className="text-slate-500 text-sm mt-2">
            <span className="font-medium text-slate-700">{email}</span> адресіне<br />
            6 таңбалы код жіберілді
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Code inputs */}
            <div className="flex gap-2 justify-center" onPaste={handlePaste}>
              {codes.map((digit, i) => (
                <input
                  key={i}
                  ref={el => { inputs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={e => handleChange(i, e.target.value)}
                  onKeyDown={e => handleKeyDown(i, e)}
                  className="w-11 h-14 text-center text-xl font-bold border-2 rounded-xl outline-none transition-colors text-slate-800
                    border-slate-200 focus:border-blue-500"
                />
              ))}
            </div>

            {error && (
              <p className="text-red-500 text-sm bg-red-50 rounded-xl px-4 py-2.5 text-center">{error}</p>
            )}

            {resent && (
              <p className="text-green-600 text-sm bg-green-50 rounded-xl px-4 py-2.5 text-center">Код қайта жіберілді ✓</p>
            )}

            <button
              type="submit"
              disabled={loading || codes.join("").length < 6}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm transition-colors"
            >
              {loading ? "Тексерілуде..." : "Растау"}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-4">
            Код келмеді ме?{" "}
            <button
              onClick={handleResend}
              disabled={resending}
              className="text-blue-600 hover:underline font-medium disabled:opacity-50"
            >
              {resending ? "Жіберілуде..." : "Қайта жіберу"}
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}

export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyForm />
    </Suspense>
  );
}
