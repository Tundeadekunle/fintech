"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  CheckCircle2,
  Clock,
  MapPin,
  CreditCard,
  Copy,
  Check,
  Tag,
  FileText,
} from "lucide-react";
import { useFinance } from "@/context/FinanceContext";
import { formatCurrency } from "@/data/mockData";
import { Transaction, TransactionCategory } from "@/types/finance";

const CATEGORIES: TransactionCategory[] = [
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

export function TransactionDrawer() {
  const { selectedTransaction, setSelectedTransaction } = useFinance();

  return (
    <AnimatePresence>
      {selectedTransaction && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedTransaction(null)}
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
          />

          <TransactionDrawerContent
            key={selectedTransaction.id}
            selectedTransaction={selectedTransaction}
          />
        </div>
      )}
    </AnimatePresence>
  );
}

function TransactionDrawerContent({
  selectedTransaction,
}: {
  selectedTransaction: Transaction;
}) {
  const { setSelectedTransaction, updateTransactionDetails, privacyMode } =
    useFinance();

  const [note, setNote] = useState(selectedTransaction.note || "");
  const [category, setCategory] = useState<TransactionCategory>(
    selectedTransaction.category
  );
  const [copiedId, setCopiedId] = useState(false);

  const handleSave = () => {
    updateTransactionDetails(selectedTransaction.id, { note, category });
  };

  const copyReceipt = () => {
    const summary = `Aurelia Receipt | ${selectedTransaction.merchant} | ${formatCurrency(
      selectedTransaction.amount,
      selectedTransaction.currency,
      { signed: true }
    )} | Ref: ${selectedTransaction.id}`;
    navigator.clipboard?.writeText(summary);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  return (
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Transaction receipt details"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="relative z-10 w-full max-w-md bg-surface border-l border-slate-900/10 dark:border-white/[0.08] h-full flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-900/10 dark:border-white/[0.07] flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-ink-muted font-semibold">
                  Transaction Receipt
                </p>
                <p className="text-xs font-mono text-ink-secondary mt-0.5">
                  Ref #{selectedTransaction.id}
                </p>
              </div>
              <button
                onClick={() => setSelectedTransaction(null)}
                className="p-2 rounded-xl bg-elevated text-ink-muted hover:text-ink transition-colors"
                aria-label="Close receipt"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Amount hero */}
              <div className="rounded-2xl bg-elevated/80 border border-slate-900/10 dark:border-white/[0.07] p-5 text-center">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full mb-3 ${
                    selectedTransaction.status === "completed"
                      ? "bg-emerald-500/15 text-emerald-500"
                      : "bg-amber-500/15 text-amber-500"
                  }`}
                >
                  {selectedTransaction.status === "completed" ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Clock className="w-3.5 h-3.5" />
                  )}
                  <span className="capitalize">{selectedTransaction.status}</span>
                </span>

                <p
                  className={`font-mono text-3xl font-bold tracking-tight ${
                    selectedTransaction.amount > 0 ? "text-emerald-500" : "text-ink"
                  }`}
                >
                  {formatCurrency(
                    selectedTransaction.amount,
                    selectedTransaction.currency,
                    { signed: true, masked: privacyMode }
                  )}
                </p>
                <p className="text-sm font-semibold text-ink mt-2">
                  {selectedTransaction.merchant}
                </p>
                <p className="text-xs text-ink-muted mt-0.5">
                  {selectedTransaction.subtitle}
                </p>
              </div>

              {/* Metadata rows */}
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between py-2 border-b border-slate-900/5 dark:border-white/[0.06]">
                  <span className="text-ink-muted">Settlement Date</span>
                  <span className="font-mono text-ink font-medium">
                    {new Date(selectedTransaction.date).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>

                {selectedTransaction.currency !== "USD" && (
                  <div className="flex items-center justify-between py-2 border-b border-slate-900/5 dark:border-white/[0.06]">
                    <span className="text-ink-muted">USD Equivalent</span>
                    <span className="font-mono text-ink font-medium">
                      {formatCurrency(selectedTransaction.usdEquivalent, "USD", {
                        signed: true,
                        masked: privacyMode,
                      })}
                    </span>
                  </div>
                )}

                {selectedTransaction.fxDetails && (
                  <div className="flex items-center justify-between py-2 border-b border-slate-900/5 dark:border-white/[0.06]">
                    <span className="text-ink-muted">FX Conversion</span>
                    <span className="font-mono text-emerald-500 font-medium">
                      {formatCurrency(
                        selectedTransaction.fxDetails.fromAmount,
                        selectedTransaction.fxDetails.fromCurrency
                      )}{" "}
                      →{" "}
                      {formatCurrency(
                        selectedTransaction.fxDetails.toAmount,
                        selectedTransaction.fxDetails.toCurrency
                      )}
                    </span>
                  </div>
                )}

                {selectedTransaction.cardLast4 && (
                  <div className="flex items-center justify-between py-2 border-b border-slate-900/5 dark:border-white/[0.06]">
                    <span className="text-ink-muted flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5" /> Payment Method
                    </span>
                    <span className="font-mono text-ink font-medium">
                      Aurelia Card ••{selectedTransaction.cardLast4}
                    </span>
                  </div>
                )}

                {selectedTransaction.location && (
                  <div className="flex items-center justify-between py-2 border-b border-slate-900/5 dark:border-white/[0.06]">
                    <span className="text-ink-muted flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" /> Location / Rail
                    </span>
                    <span className="text-ink font-medium">
                      {selectedTransaction.location}
                    </span>
                  </div>
                )}
              </div>

              {/* Editable Category & Memo */}
              <div className="space-y-3 pt-2">
                <div>
                  <label className="text-xs font-medium text-ink-secondary flex items-center gap-1.5 mb-1.5">
                    <Tag className="w-3.5 h-3.5" /> Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as TransactionCategory)
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-ink-secondary flex items-center gap-1.5 mb-1.5">
                    <FileText className="w-3.5 h-3.5" /> Memo / Tax Note
                  </label>
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Add accounting note or project code..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-5 border-t border-slate-900/10 dark:border-white/[0.07] flex items-center gap-2.5">
              <button
                onClick={copyReceipt}
                className="flex-1 py-2.5 rounded-xl bg-elevated hover:bg-slate-900/10 dark:hover:bg-white/10 text-xs font-semibold text-ink flex items-center justify-center gap-2 transition-colors"
              >
                {copiedId ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy Summary
                  </>
                )}
              </button>
              <button
                onClick={handleSave}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors"
              >
                Save Changes
              </button>
            </div>
          </motion.aside>
  );
}
