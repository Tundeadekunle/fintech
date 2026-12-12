"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  Download,
  Filter,
  ArrowUpDown,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { useFinance } from "@/context/FinanceContext";
import { TransactionCategory, TransactionType } from "@/types/finance";
import { formatCurrency } from "@/data/mockData";

const CATEGORIES: ("All" | TransactionCategory)[] = [
  "All",
  "Income",
  "Dining",
  "Travel",
  "Software",
  "Shopping",
  "Housing",
  "Transfer",
  "Investment",
  "FX Exchange",
  "Utilities",
];

export function TransactionsView() {
  const {
    transactions,
    privacyMode,
    setSelectedTransaction,
    pushToast,
  } = useFinance();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All" | TransactionCategory>("All");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [sortBy, setSortBy] = useState<"date" | "amount">("date");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions
      .filter((t) => {
        if (category !== "All" && t.category !== category) return false;
        if (typeFilter !== "all" && t.type !== typeFilter) return false;
        if (
          q &&
          !t.merchant.toLowerCase().includes(q) &&
          !t.subtitle.toLowerCase().includes(q) &&
          !t.category.toLowerCase().includes(q) &&
          !(t.note || "").toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "amount") {
          return Math.abs(b.usdEquivalent) - Math.abs(a.usdEquivalent);
        }
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      });
  }, [transactions, query, category, typeFilter, sortBy]);

  const totals = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    filtered.forEach((t) => {
      if (t.usdEquivalent > 0) inflow += t.usdEquivalent;
      else outflow += Math.abs(t.usdEquivalent);
    });
    return { inflow, outflow };
  }, [filtered]);

  const exportCsv = () => {
    const header = "ID,Date,Merchant,Category,Type,Amount,Currency,USD Equivalent,Status,Note";
    const rows = filtered.map((t) =>
      [
        t.id,
        t.date,
        `"${t.merchant.replace(/"/g, '""')}"`,
        t.category,
        t.type,
        t.amount,
        t.currency,
        t.usdEquivalent.toFixed(2),
        t.status,
        `"${(t.note || "").replace(/"/g, '""')}"`,
      ].join(",")
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aurelia-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: "CSV statement exported",
      description: `Downloaded ${filtered.length} filtered ledger entries.`,
      variant: "success",
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-500">
            Auditable Statement History
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
            Transactions Ledger
          </h1>
        </div>

        <button
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl surface-card hover:bg-elevated text-ink font-bold text-xs transition-colors self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-emerald-500" />
          Export CSV ({filtered.length})
        </button>
      </div>

      {/* Filters + Summary Bar */}
      <section className="surface-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search merchant, memo, location, or reference..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/[0.08] text-sm text-ink focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/[0.08]">
              <Filter className="w-3.5 h-3.5 text-ink-muted" />
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as "All" | TransactionCategory)
                }
                className="bg-transparent text-xs font-semibold text-ink focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-surface">
                    {c === "All" ? "All Categories" : c}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "all" | TransactionType)
              }
              className="px-3 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/[0.08] text-xs font-semibold text-ink focus:outline-none"
            >
              <option value="all">All Types</option>
              <option value="credit">Credits / Inflows</option>
              <option value="debit">Debits / Spend</option>
              <option value="fx">FX Conversions</option>
              <option value="investment">Investments</option>
            </select>

            <button
              onClick={() =>
                setSortBy((s) => (s === "date" ? "amount" : "date"))
              }
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/[0.08] text-xs font-semibold text-ink hover:border-emerald-500/40 transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-emerald-500" />
              Sort: {sortBy === "date" ? "Newest" : "Largest"}
            </button>
          </div>
        </div>

        {/* Totals Strip */}
        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-900/5 dark:border-white/[0.06] text-xs">
          <span className="text-ink-muted">
            Showing <strong className="text-ink">{filtered.length}</strong> entries
          </span>
          <span className="font-mono text-emerald-500 font-semibold">
            Inflows: +{formatCurrency(totals.inflow, "USD", { masked: privacyMode })}
          </span>
          <span className="font-mono text-ink-secondary font-semibold">
            Outflows: -{formatCurrency(totals.outflow, "USD", { masked: privacyMode })}
          </span>
        </div>
      </section>

      {/* Ledger Table */}
      <section className="surface-card rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-900/10 dark:border-white/[0.07] text-[11px] uppercase tracking-wider text-ink-muted bg-elevated/40">
                <th className="py-3.5 px-5 font-semibold">Counterparty</th>
                <th className="py-3.5 px-4 font-semibold">Category</th>
                <th className="py-3.5 px-4 font-semibold">Date</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-5 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/5 dark:divide-white/[0.06] text-sm">
              {filtered.map((tx) => (
                <tr
                  key={tx.id}
                  onClick={() => setSelectedTransaction(tx)}
                  className="hover:bg-elevated/60 cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                          tx.amount > 0
                            ? "bg-emerald-500/15 text-emerald-500"
                            : tx.type === "fx"
                              ? "bg-amber-500/15 text-amber-500"
                              : "bg-elevated text-ink-secondary"
                        }`}
                      >
                        {tx.merchant.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-ink truncate max-w-[260px]">
                          {tx.merchant}
                        </p>
                        <p className="text-xs text-ink-muted truncate max-w-[260px]">
                          {tx.note || tx.subtitle}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-elevated text-ink-secondary">
                      {tx.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-ink-secondary">
                    {new Date(tx.date).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        tx.status === "completed"
                          ? "text-emerald-500"
                          : "text-amber-500"
                      }`}
                    >
                      {tx.status === "completed" ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      <span className="capitalize">{tx.status}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <p
                      className={`font-mono font-bold ${
                        tx.amount > 0 ? "text-emerald-500" : "text-ink"
                      }`}
                    >
                      {formatCurrency(tx.amount, tx.currency, {
                        signed: true,
                        masked: privacyMode,
                      })}
                    </p>
                    {tx.currency !== "USD" && (
                      <p className="font-mono text-[11px] text-ink-muted">
                        ≈{" "}
                        {formatCurrency(tx.usdEquivalent, "USD", {
                          signed: true,
                          masked: privacyMode,
                        })}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="py-16 text-center text-sm text-ink-muted">
              No ledger entries match your active filters.
            </div>
          )}
        </div>
      </section>
    </motion.div>
  );
}
