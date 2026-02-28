"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { Transaction, Category, TransactionType } from "./types";

type Tab = "transactions" | "categories" | "charts";

const CHART_COLORS = ["#22c55e", "#ef4444", "#3b82f6", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316", "#64748b", "#a855f7"];

function fmtMonth(y: number, m: number) {
  return new Date(y, m - 1).toLocaleDateString("kk-KZ", { month: "long", year: "numeric" });
}

export default function Home() {
  const { data: session } = useSession();
  const [tab, setTab] = useState<Tab>("transactions");

  // ── Data ──────────────────────────────────────────────────────────────────
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Month filter ───────────────────────────────────────────────────────────
  const now = new Date();
  const [filterYear, setFilterYear] = useState(now.getFullYear());
  const [filterMonth, setFilterMonth] = useState(now.getMonth() + 1);

  function prevMonth() {
    if (filterMonth === 1) { setFilterYear(y => y - 1); setFilterMonth(12); }
    else setFilterMonth(m => m - 1);
  }
  function nextMonth() {
    if (filterMonth === 12) { setFilterYear(y => y + 1); setFilterMonth(1); }
    else setFilterMonth(m => m + 1);
  }
  const isCurrentMonth = filterYear === now.getFullYear() && filterMonth === now.getMonth() + 1;

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchTransactions = useCallback(async (year: number, month: number) => {
    const from = `${year}-${String(month).padStart(2, "0")}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const to = `${year}-${String(month).padStart(2, "0")}-${lastDay}`;
    const res = await fetch(`/api/transactions?from=${from}&to=${to}`);
    const data = await res.json();
    setTransactions(data);
  }, []);

  const fetchCategories = useCallback(async () => {
    const res = await fetch("/api/categories");
    setCategories(await res.json());
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchTransactions(filterYear, filterMonth), fetchCategories()])
      .finally(() => setLoading(false));
  }, [filterYear, filterMonth, fetchTransactions, fetchCategories]);

  // ── Add transaction form ───────────────────────────────────────────────────
  const [form, setForm] = useState({
    title: "", amount: "",
    type: "income" as TransactionType,
    categoryId: "",
    date: new Date().toISOString().slice(0, 10),
    note: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");

  const filteredFormCategories = categories.filter(c => c.type === form.type);

  useEffect(() => {
    const first = categories.find(c => c.type === form.type);
    setForm(f => ({ ...f, categoryId: first?.id ?? "" }));
  }, [form.type, categories]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.amount || Number(form.amount) <= 0 || !form.categoryId) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: form.title, amount: Number(form.amount), type: form.type, categoryId: form.categoryId, date: form.date, note: form.note }),
      });
      if (res.ok) {
        const tx: Transaction = await res.json();
        // only add to list if it's in current month filter
        const txMonth = new Date(tx.date).getMonth() + 1;
        const txYear = new Date(tx.date).getFullYear();
        if (txYear === filterYear && txMonth === filterMonth) {
          setTransactions(prev => [tx, ...prev]);
        }
        setForm(f => ({ ...f, title: "", amount: "", note: "" }));
      }
    } finally { setSubmitting(false); }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    setTransactions(prev => prev.filter(t => t.id !== id));
  }

  // ── Edit transaction ───────────────────────────────────────────────────────
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editForm, setEditForm] = useState({ title: "", amount: "", categoryId: "", date: "", note: "" });
  const [editSubmitting, setEditSubmitting] = useState(false);

  function startEdit(t: Transaction) {
    setEditingTx(t);
    setEditForm({ title: t.title, amount: String(t.amount), categoryId: t.categoryId, date: t.date, note: t.note ?? "" });
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTx || !editForm.title.trim() || !editForm.amount) return;
    setEditSubmitting(true);
    try {
      const res = await fetch(`/api/transactions/${editingTx.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editForm.title, amount: Number(editForm.amount), categoryId: editForm.categoryId, date: editForm.date, note: editForm.note }),
      });
      if (res.ok) {
        const updated: Transaction = await res.json();
        setTransactions(prev => prev.map(t => t.id === updated.id ? updated : t));
        setEditingTx(null);
      }
    } finally { setEditSubmitting(false); }
  }

  // ── Stats ──────────────────────────────────────────────────────────────────
  const { totalIncome, totalExpense, balance } = useMemo(() => {
    const totalIncome = transactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const totalExpense = transactions.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
    return { totalIncome, totalExpense, balance: totalIncome - totalExpense };
  }, [transactions]);

  const filteredList = transactions.filter(t => typeFilter === "all" || t.type === typeFilter);

  // ── Chart data ─────────────────────────────────────────────────────────────
  const expenseByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    transactions.filter(t => t.type === "expense").forEach(t => {
      map[t.category.name] = (map[t.category.name] ?? 0) + t.amount;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [transactions]);

  const incomeByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    transactions.filter(t => t.type === "income").forEach(t => {
      map[t.category.name] = (map[t.category.name] ?? 0) + t.amount;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [transactions]);

  function fmt(n: number) { return n.toLocaleString("kk-KZ") + " ₸"; }

  // ── Category management ────────────────────────────────────────────────────
  const [catForm, setCatForm] = useState({ name: "", type: "income" as TransactionType });
  const [catSubmitting, setCatSubmitting] = useState(false);
  const [catError, setCatError] = useState("");
  const [editingCat, setEditingCat] = useState<{ id: string; name: string } | null>(null);

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    setCatSubmitting(true); setCatError("");
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: catForm.name.trim(), type: catForm.type }),
      });
      if (res.ok) {
        const cat: Category = await res.json();
        setCategories(prev => [...prev, cat].sort((a, b) => a.name.localeCompare(b.name)));
        setCatForm(f => ({ ...f, name: "" }));
      } else {
        const err = await res.json();
        setCatError(err.error);
      }
    } finally { setCatSubmitting(false); }
  }

  async function handleEditCategory(id: string, name: string) {
    const res = await fetch(`/api/categories/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const updated: Category = await res.json();
      setCategories(prev => prev.map(c => c.id === id ? updated : c));
      setEditingCat(null);
    }
  }

  async function handleDeleteCategory(id: string) {
    const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
    if (res.status === 204) setCategories(prev => prev.filter(c => c.id !== id));
    else { const err = await res.json(); alert(err.error); }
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
      <div className="max-w-2xl mx-auto space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between pt-4 pb-2">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Бюджет трекер</h1>
            {session?.user?.name && (
              <Link href="/profile" className="text-slate-500 text-sm mt-0.5 hover:text-blue-500 transition-colors">
                {session.user.name}
              </Link>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Link href="/profile"
              className="w-8 h-8 flex items-center justify-center rounded-full bg-blue-100 text-blue-600 text-sm font-bold hover:bg-blue-200 transition-colors"
              title="Профиль">
              {session?.user?.name?.[0]?.toUpperCase() ?? "?"}
            </Link>
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="text-sm text-slate-400 hover:text-red-500 transition-colors px-3 py-1.5 rounded-xl hover:bg-red-50"
            >
              Шығу
            </button>
          </div>
        </div>

        {/* Month selector */}
        <div className="flex items-center justify-between bg-white rounded-2xl px-4 py-3 shadow-sm border border-slate-100">
          <button onClick={prevMonth} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-600 text-lg">‹</button>
          <div className="text-center">
            <p className="text-sm font-semibold text-slate-700 capitalize">{fmtMonth(filterYear, filterMonth)}</p>
            {!isCurrentMonth && (
              <button onClick={() => { setFilterYear(now.getFullYear()); setFilterMonth(now.getMonth() + 1); }}
                className="text-xs text-blue-500 hover:underline mt-0.5">Бүгінге оралу</button>
            )}
          </div>
          <button onClick={nextMonth} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-600 text-lg">›</button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-xs text-slate-400 mb-1">Кіріс</p>
            <p className="text-base font-bold text-green-600">{fmt(totalIncome)}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-xs text-slate-400 mb-1">Шығыс</p>
            <p className="text-base font-bold text-red-500">{fmt(totalExpense)}</p>
          </div>
          <div className={`rounded-2xl p-4 shadow-sm border text-center ${balance >= 0 ? "bg-green-50 border-green-100" : "bg-red-50 border-red-100"}`}>
            <p className="text-xs text-slate-400 mb-1">Баланс</p>
            <p className={`text-base font-bold ${balance >= 0 ? "text-green-700" : "text-red-600"}`}>{fmt(balance)}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex rounded-xl overflow-hidden border border-slate-200 bg-white">
          {(["transactions", "categories", "charts"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-2.5 text-sm font-medium transition-colors ${tab === t ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-50"}`}>
              {t === "transactions" ? "Транзакциялар" : t === "categories" ? "Категориялар" : "Есеп"}
            </button>
          ))}
        </div>

        {/* ── TRANSACTIONS TAB ── */}
        {tab === "transactions" && (
          <>
            {/* Add form */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
              <h2 className="font-semibold text-slate-700 mb-4">Транзакция қосу</h2>
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="flex rounded-xl overflow-hidden border border-slate-200">
                  <button type="button" onClick={() => setForm(f => ({ ...f, type: "income" }))}
                    className={`flex-1 py-2 text-sm font-medium transition-colors ${form.type === "income" ? "bg-green-500 text-white" : "bg-white text-slate-500 hover:bg-slate-50"}`}>
                    + Кіріс
                  </button>
                  <button type="button" onClick={() => setForm(f => ({ ...f, type: "expense" }))}
                    className={`flex-1 py-2 text-sm font-medium transition-colors ${form.type === "expense" ? "bg-red-500 text-white" : "bg-white text-slate-500 hover:bg-slate-50"}`}>
                    − Шығыс
                  </button>
                </div>
                <input type="text" placeholder="Атауы" value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400" required />
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" placeholder="Сома (₸)" value={form.amount} min="1"
                    onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                    className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400" required />
                  <select value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
                    className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400 bg-white">
                    {filteredFormCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                    className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400" />
                  <input type="text" placeholder="Ескертпе (міндетті емес)" value={form.note}
                    onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                    className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400" />
                </div>
                <button type="submit" disabled={submitting}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm transition-colors">
                  {submitting ? "Қосылуда..." : "Қосу"}
                </button>
              </form>
            </div>

            {/* Edit modal */}
            {editingTx && (
              <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-2xl p-5 w-full max-w-md shadow-xl">
                  <h2 className="font-semibold text-slate-700 mb-4">Транзакцияны өзгерту</h2>
                  <form onSubmit={handleEditSubmit} className="space-y-3">
                    <input type="text" placeholder="Атауы" value={editForm.title}
                      onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))}
                      className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400" required />
                    <div className="grid grid-cols-2 gap-3">
                      <input type="number" placeholder="Сома (₸)" value={editForm.amount} min="1"
                        onChange={e => setEditForm(f => ({ ...f, amount: e.target.value }))}
                        className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400" required />
                      <select value={editForm.categoryId} onChange={e => setEditForm(f => ({ ...f, categoryId: e.target.value }))}
                        className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400 bg-white">
                        {categories.filter(c => c.type === editingTx.type).map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input type="date" value={editForm.date} onChange={e => setEditForm(f => ({ ...f, date: e.target.value }))}
                        className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400" />
                      <input type="text" placeholder="Ескертпе" value={editForm.note}
                        onChange={e => setEditForm(f => ({ ...f, note: e.target.value }))}
                        className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400" />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button type="button" onClick={() => setEditingTx(null)}
                        className="flex-1 border border-slate-200 text-slate-600 font-medium py-2.5 rounded-xl text-sm hover:bg-slate-50 transition-colors">
                        Болдырмау
                      </button>
                      <button type="submit" disabled={editSubmitting}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm transition-colors">
                        {editSubmitting ? "Сақталуда..." : "Сақтау"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Transaction list */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-700">Транзакциялар</h2>
                <div className="flex gap-1 text-xs">
                  {(["all", "income", "expense"] as const).map(f => (
                    <button key={f} onClick={() => setTypeFilter(f)}
                      className={`px-3 py-1 rounded-full transition-colors ${typeFilter === f ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}>
                      {f === "all" ? "Барлығы" : f === "income" ? "Кіріс" : "Шығыс"}
                    </button>
                  ))}
                </div>
              </div>

              {filteredList.length === 0 ? (
                <p className="text-center text-slate-400 text-sm py-8">Транзакция жоқ</p>
              ) : (
                <ul className="space-y-1">
                  {filteredList.map(t => (
                    <li key={t.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 group">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm ${t.type === "income" ? "bg-green-100 text-green-600" : "bg-red-100 text-red-500"}`}>
                          {t.type === "income" ? "↑" : "↓"}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-700 truncate">{t.title}</p>
                          <p className="text-xs text-slate-400 truncate">
                            {t.category.name} · {t.date}
                            {t.note && <span className="ml-1 italic">· {t.note}</span>}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        <span className={`text-sm font-semibold ${t.type === "income" ? "text-green-600" : "text-red-500"}`}>
                          {t.type === "income" ? "+" : "−"}{fmt(t.amount)}
                        </span>
                        <button onClick={() => startEdit(t)}
                          className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-blue-400 transition-all px-1 text-xs"
                          title="Өзгерту">✎</button>
                        <button onClick={() => handleDelete(t.id)}
                          className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400 transition-all text-lg leading-none"
                          title="Жою">×</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        {/* ── CATEGORIES TAB ── */}
        {tab === "categories" && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 space-y-5">
            <div>
              <h2 className="font-semibold text-slate-700 mb-3">Категория қосу</h2>
              <form onSubmit={handleAddCategory} className="space-y-3">
                <div className="flex rounded-xl overflow-hidden border border-slate-200">
                  <button type="button" onClick={() => setCatForm(f => ({ ...f, type: "income" }))}
                    className={`flex-1 py-2 text-sm font-medium transition-colors ${catForm.type === "income" ? "bg-green-500 text-white" : "bg-white text-slate-500 hover:bg-slate-50"}`}>
                    Кіріс
                  </button>
                  <button type="button" onClick={() => setCatForm(f => ({ ...f, type: "expense" }))}
                    className={`flex-1 py-2 text-sm font-medium transition-colors ${catForm.type === "expense" ? "bg-red-500 text-white" : "bg-white text-slate-500 hover:bg-slate-50"}`}>
                    Шығыс
                  </button>
                </div>
                <div className="flex gap-2">
                  <input type="text" placeholder="Категория атауы" value={catForm.name}
                    onChange={e => setCatForm(f => ({ ...f, name: e.target.value }))}
                    className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400" required />
                  <button type="submit" disabled={catSubmitting}
                    className="px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl text-sm transition-colors">
                    Қосу
                  </button>
                </div>
                {catError && <p className="text-red-500 text-xs">{catError}</p>}
              </form>
            </div>

            <CategorySection title="Кіріс категориялары" type="income"
              categories={categories.filter(c => c.type === "income")}
              editingCat={editingCat} setEditingCat={setEditingCat}
              onEdit={handleEditCategory} onDelete={handleDeleteCategory} />
            <CategorySection title="Шығыс категориялары" type="expense"
              categories={categories.filter(c => c.type === "expense")}
              editingCat={editingCat} setEditingCat={setEditingCat}
              onEdit={handleEditCategory} onDelete={handleDeleteCategory} />
          </div>
        )}

        {/* ── CHARTS TAB ── */}
        {tab === "charts" && (
          <div className="space-y-4">
            {transactions.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100 text-center">
                <p className="text-slate-400 text-sm">Бұл айда транзакция жоқ</p>
              </div>
            ) : (
              <>
                {/* Income vs Expense bar */}
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                  <h3 className="font-semibold text-slate-700 mb-4">Кіріс vs Шығыс</h3>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={[{ name: "Ай", Кіріс: totalIncome, Шығыс: totalExpense }]} barSize={48}>
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#94a3b8" }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }}
                        tickFormatter={v => (v >= 1000 ? (v / 1000).toFixed(0) + "k" : v)} />
                      <Tooltip formatter={(v) => fmt(Number(v))} />
                      <Bar dataKey="Кіріс" fill="#22c55e" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Шығыс" fill="#ef4444" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Expense by category pie */}
                {expenseByCategory.length > 0 && (
                  <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                    <h3 className="font-semibold text-slate-700 mb-4">Шығыс категория бойынша</h3>
                    <ResponsiveContainer width="100%" height={240}>
                      <PieChart>
                        <Pie data={expenseByCategory} dataKey="value" nameKey="name"
                          cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                          labelLine={false}>
                          {expenseByCategory.map((_, i) => (
                            <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => fmt(Number(v))} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Income by category */}
                {incomeByCategory.length > 0 && (
                  <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                    <h3 className="font-semibold text-slate-700 mb-4">Кіріс категория бойынша</h3>
                    <div className="space-y-2">
                      {incomeByCategory.sort((a, b) => b.value - a.value).map((item, i) => (
                        <div key={item.name}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-slate-600">{item.name}</span>
                            <span className="font-medium text-green-600">{fmt(item.value)}</span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full rounded-full bg-green-500"
                              style={{ width: `${(item.value / totalIncome) * 100}%`, backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

function CategorySection({ title, categories, editingCat, setEditingCat, onEdit, onDelete }: {
  title: string; type: TransactionType;
  categories: Category[];
  editingCat: { id: string; name: string } | null;
  setEditingCat: (v: { id: string; name: string } | null) => void;
  onEdit: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div>
      <h3 className="text-sm font-medium text-slate-500 mb-2">{title}</h3>
      {categories.length === 0 ? (
        <p className="text-xs text-slate-400 italic">Категория жоқ</p>
      ) : (
        <ul className="space-y-1">
          {categories.map(c => (
            <li key={c.id} className="flex items-center gap-2 group">
              {editingCat?.id === c.id ? (
                <>
                  <input autoFocus value={editingCat.name}
                    onChange={e => setEditingCat({ id: c.id, name: e.target.value })}
                    onKeyDown={e => { if (e.key === "Enter") onEdit(c.id, editingCat.name); if (e.key === "Escape") setEditingCat(null); }}
                    className="flex-1 border border-blue-300 rounded-lg px-3 py-1.5 text-sm text-slate-800 outline-none" />
                  <button onClick={() => onEdit(c.id, editingCat.name)} className="text-xs text-blue-600 hover:text-blue-800 font-medium">Сақтау</button>
                  <button onClick={() => setEditingCat(null)} className="text-xs text-slate-400 hover:text-slate-600">Болдырмау</button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm text-slate-700 px-3 py-1.5 rounded-lg hover:bg-slate-50">{c.name}</span>
                  <button onClick={() => setEditingCat({ id: c.id, name: c.name })}
                    className="opacity-0 group-hover:opacity-100 text-xs text-slate-400 hover:text-blue-500 transition-all">өзгерту</button>
                  <button onClick={() => onDelete(c.id)}
                    className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400 transition-all text-lg leading-none" title="Жою">×</button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
