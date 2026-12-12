"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  ArrowUpDown,
  UserPlus,
  Clock,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useFinance } from "@/context/FinanceContext";
import { CurrencyCode } from "@/types/finance";
import {
  CURRENCY_META,
  formatCurrency,
  getFxRate,
} from "@/data/mockData";

export function TransfersView() {
  const {
    wallets,
    recipients,
    scheduled,
    sendMoney,
    convertCurrency,
    addRecipient,
    toggleScheduledPayment,
    privacyMode,
  } = useFinance();

  // Send form state
  const [selectedRec, setSelectedRec] = useState(recipients[0]?.id || "");
  const [sendCurrency, setSendCurrency] = useState<CurrencyCode>("USD");
  const [sendAmount, setSendAmount] = useState("1250");
  const [sendNote, setSendNote] = useState("");
  const [addingContact, setAddingContact] = useState(false);
  const [newName, setNewName] = useState("");
  const [newBank, setNewBank] = useState("");
  const [newHandle, setNewHandle] = useState("");
  const [newCur, setNewCur] = useState<CurrencyCode>("USD");

  // FX desk state
  const [fxFrom, setFxFrom] = useState<CurrencyCode>("USD");
  const [fxTo, setFxTo] = useState<CurrencyCode>("EUR");
  const [fxAmount, setFxAmount] = useState("2500");

  const fxRate = getFxRate(fxFrom, fxTo);
  const fxParsed = parseFloat(fxAmount) || 0;
  const fxOutput = fxParsed * fxRate;

  const sourceSendWallet = wallets.find((w) => w.currency === sendCurrency);
  const sourceFxWallet = wallets.find((w) => w.currency === fxFrom);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(sendAmount);
    if (isNaN(num) || num <= 0) return;
    const ok = sendMoney({
      recipientId: selectedRec,
      amount: num,
      currency: sendCurrency,
      note: sendNote,
    });
    if (ok) {
      setSendNote("");
    }
  };

  const handleCreateRecipient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newBank.trim()) return;
    const created = addRecipient({
      name: newName.trim(),
      bank: newBank.trim(),
      handle: newHandle.trim() || "Wire ••" + Math.floor(1000 + Math.random() * 9000),
      currency: newCur,
    });
    setSelectedRec(created.id);
    setAddingContact(false);
    setNewName("");
    setNewBank("");
    setNewHandle("");
  };

  const handleConvert = (e: React.FormEvent) => {
    e.preventDefault();
    if (fxParsed <= 0 || fxFrom === fxTo) return;
    convertCurrency({ from: fxFrom, to: fxTo, amount: fxParsed });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-500">
          Global Payment Rails
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
          Transfers & Interbank FX
        </h1>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* SEND MONEY PANEL */}
        <section className="xl:col-span-7 surface-card rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-ink">Instant Global Wire</h2>
              <p className="text-xs text-ink-muted">
                Select a verified beneficiary or add a new counterparty
              </p>
            </div>
            <button
              onClick={() => setAddingContact((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-elevated hover:bg-emerald-500/15 hover:text-emerald-500 text-xs font-semibold text-ink transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {addingContact ? "Cancel" : "New Contact"}
            </button>
          </div>

          <AnimatePresence>
            {addingContact && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleCreateRecipient}
                className="overflow-hidden rounded-2xl bg-elevated p-4 border border-emerald-500/25 space-y-3"
              >
                <p className="text-xs font-bold text-ink">Add New Beneficiary</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Full Name / Entity"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-surface border border-slate-900/10 dark:border-white/10 text-xs text-ink"
                  />
                  <input
                    required
                    placeholder="Bank Name (e.g. HSBC UK)"
                    value={newBank}
                    onChange={(e) => setNewBank(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-surface border border-slate-900/10 dark:border-white/10 text-xs text-ink"
                  />
                  <input
                    placeholder="IBAN / Handle (Optional)"
                    value={newHandle}
                    onChange={(e) => setNewHandle(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-surface border border-slate-900/10 dark:border-white/10 text-xs text-ink"
                  />
                  <select
                    value={newCur}
                    onChange={(e) => setNewCur(e.target.value as CurrencyCode)}
                    className="px-3 py-2 rounded-xl bg-surface border border-slate-900/10 dark:border-white/10 text-xs text-ink"
                  >
                    {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
                >
                  Save Beneficiary
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Horizontal Recipient Pills */}
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {recipients.map((r) => {
              const active = r.id === selectedRec;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRec(r.id)}
                  className={`shrink-0 flex items-center gap-2.5 px-3 py-2.5 rounded-2xl border transition-all text-left ${
                    active
                      ? "bg-emerald-500/10 border-emerald-500/50 shadow-sm"
                      : "bg-elevated/60 border-slate-900/10 dark:border-white/[0.07] hover:bg-elevated"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-full bg-gradient-to-br ${r.accent} flex items-center justify-center text-xs font-bold text-white shrink-0`}
                  >
                    {r.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink truncate max-w-[115px]">
                      {r.name}
                    </p>
                    <p className="text-[10px] text-ink-muted truncate max-w-[115px]">
                      {r.bank}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSend} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium text-ink-secondary block mb-1.5">
                  Source Account
                </label>
                <select
                  value={sendCurrency}
                  onChange={(e) => setSendCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3.5 py-3 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm font-semibold text-ink"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.currency}>
                      {w.currency} Wallet
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <div className="flex justify-between text-xs mb-1.5">
                  <label className="font-medium text-ink-secondary">
                    Transfer Amount
                  </label>
                  <span className="font-mono text-ink-muted">
                    Available:{" "}
                    {sourceSendWallet
                      ? formatCurrency(sourceSendWallet.balance, sendCurrency, {
                          masked: privacyMode,
                        })
                      : "0"}
                  </span>
                </div>
                <input
                  type="number"
                  step="any"
                  min="1"
                  required
                  value={sendAmount}
                  onChange={(e) => setSendAmount(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 font-mono text-xl font-bold text-ink focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-ink-secondary block mb-1.5">
                Wire Reference / Memo
              </label>
              <input
                type="text"
                value={sendNote}
                onChange={(e) => setSendNote(e.target.value)}
                placeholder="e.g. Q4 consulting retainer, apartment deposit..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-elevated/60 px-4 py-3 text-xs border border-slate-900/5 dark:border-white/[0.06]">
              <div className="flex items-center gap-2 text-ink-secondary">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Estimated arrival: <strong className="text-ink">Under 15 seconds</strong></span>
              </div>
              <span className="font-mono font-semibold text-emerald-500">
                Network Fee: $0.00
              </span>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              Send {formatCurrency(parseFloat(sendAmount) || 0, sendCurrency)} Instantly
            </button>
          </form>
        </section>

        {/* INTERBANK FX DESK */}
        <section className="xl:col-span-5 surface-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-ink">Multi-Currency FX Desk</h2>
                <p className="text-xs text-ink-muted">
                  Zero markup on interbank spot rates
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-500 font-semibold">
                <RefreshCw className="w-3 h-3" /> Spot Live
              </span>
            </div>

            <form onSubmit={handleConvert} className="mt-5 space-y-3">
              <div className="rounded-2xl bg-elevated p-4 border border-slate-900/10 dark:border-white/[0.08] space-y-2">
                <div className="flex justify-between text-xs text-ink-muted">
                  <span>From</span>
                  <span className="font-mono">
                    Bal:{" "}
                    {sourceFxWallet
                      ? formatCurrency(sourceFxWallet.balance, fxFrom, {
                          masked: privacyMode,
                        })
                      : "0"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <select
                    value={fxFrom}
                    onChange={(e) => setFxFrom(e.target.value as CurrencyCode)}
                    className="px-3 py-2 rounded-xl bg-surface border border-slate-900/10 dark:border-white/10 font-bold text-sm text-ink"
                  >
                    {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="any"
                    min="1"
                    value={fxAmount}
                    onChange={(e) => setFxAmount(e.target.value)}
                    className="flex-1 min-w-0 pr-2 bg-transparent text-right font-mono text-2xl font-bold text-ink focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-center -my-1 relative z-10">
                <motion.button
                  whileTap={{ rotate: 180 }}
                  type="button"
                  onClick={() => {
                    setFxFrom(fxTo);
                    setFxTo(fxFrom);
                  }}
                  className="w-10 h-10 rounded-full bg-surface border border-slate-900/15 dark:border-white/15 flex items-center justify-center text-ink hover:text-emerald-500 hover:border-emerald-500/40 shadow-md"
                >
                  <ArrowUpDown className="w-4 h-4" />
                </motion.button>
              </div>

              <div className="rounded-2xl bg-elevated p-4 border border-slate-900/10 dark:border-white/[0.08] space-y-2">
                <div className="flex justify-between text-xs text-ink-muted">
                  <span>Receive</span>
                  <span className="font-mono text-emerald-500">
                    1 {fxFrom} = {fxRate.toFixed(4)} {fxTo}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <select
                    value={fxTo}
                    onChange={(e) => setFxTo(e.target.value as CurrencyCode)}
                    className="px-3 py-2 rounded-xl bg-surface border border-slate-900/10 dark:border-white/10 font-bold text-sm text-ink"
                  >
                    {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <div className="flex-1 text-right font-mono text-2xl font-bold text-emerald-500">
                    {formatCurrency(fxOutput, fxTo)}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-elevated/50 px-3.5 py-2.5 text-xs space-y-1.5 border border-slate-900/5 dark:border-white/[0.06]">
                <div className="flex justify-between text-ink-muted">
                  <span>Guaranteed mid-market rate</span>
                  <span className="font-mono text-ink">
                    {fxRate.toFixed(5)}
                  </span>
                </div>
                <div className="flex justify-between text-ink-muted">
                  <span>Aurelia Pro FX spread</span>
                  <span className="font-mono text-emerald-500">0.00% ($0)</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={fxFrom === fxTo}
                className="w-full py-3.5 rounded-xl bg-ink text-canvas hover:opacity-90 disabled:opacity-40 font-bold text-sm transition-all"
              >
                Execute Spot Conversion
              </button>
            </form>
          </div>
        </section>
      </div>

      {/* SCHEDULED & RECURRING PAYMENTS */}
      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-ink">
              Scheduled & Recurring Payments
            </h2>
            <p className="text-xs text-ink-muted">
              Automated wires and standing treasury instructions
            </p>
          </div>
          <span className="text-xs font-mono text-ink-muted">
            {scheduled.filter((s) => s.active).length} active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {scheduled.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-elevated/70 border border-slate-900/10 dark:border-white/[0.07] p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    item.active
                      ? "bg-emerald-500/15 text-emerald-500"
                      : "bg-slate-500/15 text-ink-muted"
                  }`}
                >
                  {item.active ? (
                    <CheckCircle2 className="w-4.5 h-4.5" />
                  ) : (
                    <Clock className="w-4.5 h-4.5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink truncate">
                    {item.recipientName}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {item.frequency} · Next: {item.nextDate}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-sm font-bold text-ink">
                  {formatCurrency(item.amount, item.currency, {
                    masked: privacyMode,
                  })}
                </span>
                <button
                  onClick={() => toggleScheduledPayment(item.id)}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                    item.active ? "bg-emerald-500" : "bg-slate-600/40"
                  }`}
                  aria-label={`Toggle ${item.recipientName}`}
                >
                  <motion.div
                    layout
                    transition={{ type: "spring", stiffness: 500, damping: 32 }}
                    className={`w-5 h-5 rounded-full bg-white shadow-sm ${
                      item.active ? "ml-auto" : "mr-auto"
                    }`}
                  />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
