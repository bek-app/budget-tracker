"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { Transaction, Category, TransactionType } from "./types";

type Tab = "transactions" | "categories";

export default function Home() {
  const [tab, setTab] = useState<Tab>("transactions");

  // ── Data ─────────────────────────────────────────────────────────────────
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Fetch helpers ─────────────────────────────────────────────────────────
  const fetchTransactions = useCallback(async () => {
    const res = await fetch("/api/transactions");
    const data = await res.json();
    setTransactions(data);
  }, []);

  const fetchCategories = useCallback(async () => {
    const res = await fetch("/api/categories");
    const data = await res.json();
    setCategories(data);
  }, []);

  useEffect(() => {
    Promise.all([fetchTransactions(), fetchCategories()]).finally(() =>
      setLoading(false)
    );
  }, [fetchTransactions, fetchCategories]);

  // ── Transaction form ──────────────────────────────────────────────────────
  const [form, setForm] = useState({
    title: "",
    amount: "",
    type: "income" as TransactionType,
    categoryId: "",
    date: new Date().toISOString().slice(0, 10),
    note: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState<"all" | TransactionType>("all");

  const filteredCategories = categories.filter((c) => c.type === form.type);

  // when type changes, reset category to first of that type
  useEffect(() => {
    const first = categories.find((c) => c.type === form.type);
    setForm((f) => ({ ...f, categoryId: first?.id ?? "" }));
  }, [form.type, categories]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.amount || Number(form.amount) <= 0 || !form.categoryId)
      return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          amount: Number(form.amount),
          type: form.type,
          categoryId: form.categoryId,
          date: form.date,
          note: form.note,
        }),
      });
      if (res.ok) {
        const tx: Transaction = await res.json();
        setTransactions((prev) => [tx, ...prev]);
        setForm((f) => ({ ...f, title: "", amount: "", note: "" }));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }

  // ── Category management ───────────────────────────────────────────────────
  const [catForm, setCatForm] = useState({ name: "", type: "income" as TransactionType });
  const [catSubmitting, setCatSubmitting] = useState(false);
  const [catError, setCatError] = useState("");
  const [editingCat, setEditingCat] = useState<{ id: string; name: string } | null>(null);

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    setCatSubmitting(true);
    setCatError("");
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: catForm.name.trim(), type: catForm.type }),
      });
      if (res.ok) {
        const cat: Category = await res.json();
        setCategories((prev) => [...prev, cat].sort((a, b) => a.name.localeCompare(b.name)));
        setCatForm((f) => ({ ...f, name: "" }));
      } else {
        const err = await res.json();
        setCatError(err.error);
      }
    } finally {
      setCatSubmitting(false);
    }
  }

  async function handleEditCategory(id: string, name: string) {
    const res = await fetch(`/api/categories/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const updated: Category = await res.json();
      setCategories((prev) => prev.map((c) => (c.id === id ? updated : c)));
      setEditingCat(null);
    }
  }

  async function handleDeleteCategory(id: string) {
    const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
    if (res.status === 204) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
    } else {
      const err = await res.json();
      alert(err.error);
    }
  }

  // ── Stats ─────────────────────────────────────────────────────────────────
  const { totalIncome, totalExpense, balance } = useMemo(() => {
    const totalIncome = transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);
    return { totalIncome, totalExpense, balance: totalIncome - totalExpense };
  }, [transactions]);

  const filtered = transactions.filter((t) => filter === "all" || t.type === filter);

  function fmt(n: number) {
    return n.toLocaleString("kk-KZ") + " ₸";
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
        <div className="text-center pt-4 pb-2">
          <h1 className="text-2xl font-bold text-slate-800">Бюджет трекер</h1>
          <p className="text-slate-500 text-sm mt-1">Кіріс және шығыс есебі</p>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-xs text-slate-400 mb-1">Кіріс</p>
            <p className="text-lg font-bold text-green-600">{fmt(totalIncome)}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-xs text-slate-400 mb-1">Шығыс</p>
            <p className="text-lg font-bold text-red-500">{fmt(totalExpense)}</p>
          </div>
          <div
            className={`rounded-2xl p-4 shadow-sm border text-center ${
              balance >= 0 ? "bg-green-50 border-green-100" : "bg-red-50 border-red-100"
            }`}
          >
            <p className="text-xs text-slate-400 mb-1">Баланс</p>
            <p className={`text-lg font-bold ${balance >= 0 ? "text-green-700" : "text-red-600"}`}>
              {fmt(balance)}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex rounded-xl overflow-hidden border border-slate-200 bg-white">
          <button
            onClick={() => setTab("transactions")}
            className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
              tab === "transactions" ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            Транзакциялар
          </button>
          <button
            onClick={() => setTab("categories")}
            className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
              tab === "categories" ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            Категориялар
          </button>
        </div>

        {/* ── TRANSACTIONS TAB ── */}
        {tab === "transactions" && (
          <>
            {/* Add transaction form */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
              <h2 className="font-semibold text-slate-700 mb-4">Транзакция қосу</h2>
              <form onSubmit={handleSubmit} className="space-y-3">
                {/* Type toggle */}
                <div className="flex rounded-xl overflow-hidden border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, type: "income" }))}
                    className={`flex-1 py-2 text-sm font-medium transition-colors ${
                      form.type === "income"
                        ? "bg-green-500 text-white"
                        : "bg-white text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    + Кіріс
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, type: "expense" }))}
                    className={`flex-1 py-2 text-sm font-medium transition-colors ${
                      form.type === "expense"
                        ? "bg-red-500 text-white"
                        : "bg-white text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    − Шығыс
                  </button>
                </div>

                <input
                  type="text"
                  placeholder="Атауы (мысалы: Дүкен)"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-400"
                  required
                />

                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    placeholder="Сома (₸)"
                    value={form.amount}
                    onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                    min="1"
                    className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-400"
                    required
                  />
                  <select
                    value={form.categoryId}
                    onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                    className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400 bg-white"
                  >
                    {filteredCategories.length === 0 && (
                      <option value="">Категория жоқ</option>
                    )}
                    {filteredCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-400"
                />

                <input
                  type="text"
                  placeholder="Ескертпе (міндетті емес)"
                  value={form.note}
                  onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-400"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl text-sm transition-colors"
                >
                  {submitting ? "Қосылуда..." : "Қосу"}
                </button>
              </form>
            </div>

            {/* Transaction list */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-700">Транзакциялар</h2>
                <div className="flex gap-1 text-xs">
                  {(["all", "income", "expense"] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`px-3 py-1 rounded-full transition-colors ${
                        filter === f
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      }`}
                    >
                      {f === "all" ? "Барлығы" : f === "income" ? "Кіріс" : "Шығыс"}
                    </button>
                  ))}
                </div>
              </div>

              {filtered.length === 0 ? (
                <p className="text-center text-slate-400 text-sm py-8">Транзакция жоқ</p>
              ) : (
                <ul className="space-y-2">
                  {filtered.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 group"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
                            t.type === "income"
                              ? "bg-green-100 text-green-600"
                              : "bg-red-100 text-red-500"
                          }`}
                        >
                          {t.type === "income" ? "↑" : "↓"}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-slate-700">{t.title}</p>
                          <p className="text-xs text-slate-400">
                            {t.category.name} · {t.date}
                            {t.note && <span className="ml-1 italic">· {t.note}</span>}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            t.type === "income" ? "text-green-600" : "text-red-500"
                          }`}
                        >
                          {t.type === "income" ? "+" : "−"}
                          {fmt(t.amount)}
                        </span>
                        <button
                          onClick={() => handleDelete(t.id)}
                          className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400 transition-all text-lg leading-none"
                          title="Жою"
                        >
                          ×
                        </button>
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
            {/* Add category */}
            <div>
              <h2 className="font-semibold text-slate-700 mb-3">Категория қосу</h2>
              <form onSubmit={handleAddCategory} className="space-y-3">
                <div className="flex rounded-xl overflow-hidden border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setCatForm((f) => ({ ...f, type: "income" }))}
                    className={`flex-1 py-2 text-sm font-medium transition-colors ${
                      catForm.type === "income"
                        ? "bg-green-500 text-white"
                        : "bg-white text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    Кіріс
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatForm((f) => ({ ...f, type: "expense" }))}
                    className={`flex-1 py-2 text-sm font-medium transition-colors ${
                      catForm.type === "expense"
                        ? "bg-red-500 text-white"
                        : "bg-white text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    Шығыс
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Категория атауы"
                    value={catForm.name}
                    onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
                    className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-blue-400"
                    required
                  />
                  <button
                    type="submit"
                    disabled={catSubmitting}
                    className="px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl text-sm transition-colors"
                  >
                    Қосу
                  </button>
                </div>
                {catError && <p className="text-red-500 text-xs">{catError}</p>}
              </form>
            </div>

            {/* Income categories */}
            <CategorySection
              title="Кіріс категориялары"
              type="income"
              categories={categories.filter((c) => c.type === "income")}
              editingCat={editingCat}
              setEditingCat={setEditingCat}
              onEdit={handleEditCategory}
              onDelete={handleDeleteCategory}
            />

            {/* Expense categories */}
            <CategorySection
              title="Шығыс категориялары"
              type="expense"
              categories={categories.filter((c) => c.type === "expense")}
              editingCat={editingCat}
              setEditingCat={setEditingCat}
              onEdit={handleEditCategory}
              onDelete={handleDeleteCategory}
            />
          </div>
        )}
      </div>
    </main>
  );
}

function CategorySection({
  title,
  categories,
  editingCat,
  setEditingCat,
  onEdit,
  onDelete,
}: {
  title: string;
  type: TransactionType;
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
          {categories.map((c) => (
            <li key={c.id} className="flex items-center gap-2 group">
              {editingCat?.id === c.id ? (
                <>
                  <input
                    autoFocus
                    value={editingCat.name}
                    onChange={(e) => setEditingCat({ id: c.id, name: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") onEdit(c.id, editingCat.name);
                      if (e.key === "Escape") setEditingCat(null);
                    }}
                    className="flex-1 border border-blue-300 rounded-lg px-3 py-1.5 text-sm outline-none"
                  />
                  <button
                    onClick={() => onEdit(c.id, editingCat.name)}
                    className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Сақтау
                  </button>
                  <button
                    onClick={() => setEditingCat(null)}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    Болдырмау
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm text-slate-700 px-3 py-1.5 rounded-lg hover:bg-slate-50">
                    {c.name}
                  </span>
                  <button
                    onClick={() => setEditingCat({ id: c.id, name: c.name })}
                    className="opacity-0 group-hover:opacity-100 text-xs text-slate-400 hover:text-blue-500 transition-all"
                  >
                    өзгерту
                  </button>
                  <button
                    onClick={() => onDelete(c.id)}
                    className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400 transition-all text-lg leading-none"
                    title="Жою"
                  >
                    ×
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
