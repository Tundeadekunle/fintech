"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Send,
  ArrowDownLeft,
  RefreshCw,
  CreditCard,
  TrendingUp,
  Vault,
  ArrowUpDown,
} from "lucide-react";
import { useFinance } from "@/context/FinanceContext";
import {
  CardFinish,
  CurrencyCode,
  TransactionCategory,
  VirtualCard,
} from "@/types/finance";
import {
  CURRENCY_META,
  formatCurrency,
  getFxRate,
} from "@/data/mockData";

export function ActionModals() {
  const { activeModal, setActiveModal } = useFinance();

  return (
    <AnimatePresence>
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveModal(null)}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="relative z-10 w-full max-w-md rounded-3xl surface-card shadow-2xl shadow-black/50 p-6 max-h-[90vh] overflow-y-auto"
          >
            <button
              onClick={() => setActiveModal(null)}
              className="absolute top-5 right-5 p-2 rounded-xl bg-elevated text-ink-muted hover:text-ink transition-colors"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            {activeModal.type === "send" && (
              <SendModalContent initialRecipientId={activeModal.recipientId} />
            )}
            {activeModal.type === "deposit" && (
              <DepositModalContent initialCurrency={activeModal.currency} />
            )}
            {activeModal.type === "fx" && (
              <FxModalContent
                initialFrom={activeModal.from}
                initialTo={activeModal.to}
              />
            )}
            {activeModal.type === "newCard" && <NewCardModalContent />}
            {activeModal.type === "trade" && (
              <TradeModalContent
                symbol={activeModal.symbol}
                initialSide={activeModal.side}
              />
            )}
            {activeModal.type === "newVault" && <NewVaultModalContent />}
            {activeModal.type === "vaultTransfer" && (
              <VaultTransferModalContent
                vaultId={activeModal.vaultId}
                direction={activeModal.direction}
              />
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function SendModalContent({ initialRecipientId }: { initialRecipientId?: string }) {
  const { wallets, recipients, sendMoney, setActiveModal } = useFinance();
  const [recipientId, setRecipientId] = useState(
    initialRecipientId || recipients[0]?.id || ""
  );
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [amount, setAmount] = useState("500");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState<TransactionCategory>("Transfer");

  const wallet = wallets.find((w) => w.currency === currency);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (isNaN(num) || num <= 0) return;
    const ok = sendMoney({ recipientId, amount: num, currency, note, category });
    if (ok) setActiveModal(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
          <Send className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-bold text-ink">Send Money</h3>
          <p className="text-xs text-ink-muted">Instant zero-fee global wire</p>
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-ink-secondary block mb-1.5">
          Recipient
        </label>
        <select
          value={recipientId}
          onChange={(e) => setRecipientId(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink focus:outline-none focus:border-emerald-500"
        >
          {recipients.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} ({r.bank})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-ink-secondary block mb-1.5">
            Source Wallet
          </label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="w-full px-3 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink focus:outline-none focus:border-emerald-500"
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.currency}>
                {w.currency} ({formatCurrency(w.balance, w.currency)})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-medium text-ink-secondary block mb-1.5">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as TransactionCategory)}
            className="w-full px-3 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink focus:outline-none focus:border-emerald-500"
          >
            {(["Transfer", "Dining", "Travel", "Housing", "Software", "Shopping"] as TransactionCategory[]).map(
              (c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-ink-secondary">
            Amount ({currency})
          </label>
          {wallet && (
            <span className="text-[11px] font-mono text-ink-muted">
              Available: {formatCurrency(wallet.balance, currency)}
            </span>
          )}
        </div>
        <input
          type="number"
          step="any"
          min="1"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-full px-4 py-3 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 font-mono text-xl font-bold text-ink focus:outline-none focus:border-emerald-500"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-ink-secondary block mb-1.5">
          Reference Note (Optional)
        </label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Invoice #409, retainer, dinner split..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink focus:outline-none focus:border-emerald-500"
        />
      </div>

      <button
        type="submit"
        className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-emerald-500/20"
      >
        Send {formatCurrency(parseFloat(amount) || 0, currency)} Now
      </button>
    </form>
  );
}

function DepositModalContent({ initialCurrency }: { initialCurrency?: CurrencyCode }) {
  const { addFunds, setActiveModal } = useFinance();
  const [currency, setCurrency] = useState<CurrencyCode>(initialCurrency || "USD");
  const [amount, setAmount] = useState("2500");
  const [source, setSource] = useState("J.P. Morgan Private Bank ••9012");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (isNaN(num) || num <= 0) return;
    addFunds({ amount: num, currency, source });
    setActiveModal(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
          <ArrowDownLeft className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-bold text-ink">Add Funds</h3>
          <p className="text-xs text-ink-muted">Instant Treasury top-up</p>
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-ink-secondary block mb-1.5">
          Funding Source
        </label>
        <select
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink"
        >
          <option>J.P. Morgan Private Bank ••9012</option>
          <option>Apple Pay Express</option>
          <option>FedNow Instant Settlement</option>
          <option>SEPA Instant Incoming</option>
        </select>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {([1000, 5000, 10000] as const).map((preset) => (
          <button
            type="button"
            key={preset}
            onClick={() => setAmount(String(preset))}
            className="py-2 rounded-xl bg-elevated hover:bg-emerald-500/15 hover:text-emerald-500 text-xs font-mono font-semibold text-ink-secondary transition-colors border border-slate-900/10 dark:border-white/[0.07]"
          >
            +{formatCurrency(preset, currency)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-1">
          <label className="text-xs font-medium text-ink-secondary block mb-1.5">
            Currency
          </label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="w-full px-3 py-3 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm font-semibold text-ink"
          >
            {(["USD", "EUR", "GBP", "JPY"] as CurrencyCode[]).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="col-span-2">
          <label className="text-xs font-medium text-ink-secondary block mb-1.5">
            Amount
          </label>
          <input
            type="number"
            step="any"
            min="1"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 font-mono text-xl font-bold text-ink"
          />
        </div>
      </div>

      <button
        type="submit"
        className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-emerald-500/20"
      >
        Deposit {formatCurrency(parseFloat(amount) || 0, currency)}
      </button>
    </form>
  );
}

function FxModalContent({
  initialFrom,
  initialTo,
}: {
  initialFrom?: CurrencyCode;
  initialTo?: CurrencyCode;
}) {
  const { wallets, convertCurrency, setActiveModal } = useFinance();
  const [from, setFrom] = useState<CurrencyCode>(initialFrom || "USD");
  const [to, setTo] = useState<CurrencyCode>(initialTo || "EUR");
  const [amount, setAmount] = useState("1000");

  const rate = getFxRate(from, to);
  const parsed = parseFloat(amount) || 0;
  const output = parsed * rate;
  const sourceWallet = wallets.find((w) => w.currency === from);

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsed <= 0 || from === to) return;
    const ok = convertCurrency({ from, to, amount: parsed });
    if (ok) setActiveModal(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
          <RefreshCw className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-bold text-ink">Instant FX Desk</h3>
          <p className="text-xs text-ink-muted">Interbank mid-market execution</p>
        </div>
      </div>

      <div className="rounded-2xl bg-elevated p-4 border border-slate-900/10 dark:border-white/[0.08] space-y-2">
        <div className="flex items-center justify-between text-xs text-ink-muted">
          <span>Sell</span>
          <span>
            Bal: {sourceWallet ? formatCurrency(sourceWallet.balance, from) : "0"}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={from}
            onChange={(e) => setFrom(e.target.value as CurrencyCode)}
            className="px-3 py-2 rounded-xl bg-surface border border-slate-900/10 dark:border-white/10 font-semibold text-sm text-ink"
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
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="flex-1 min-w-0 pr-2 bg-transparent text-right font-mono text-2xl font-bold text-ink focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-center -my-2 relative z-10">
        <button
          type="button"
          onClick={swap}
          className="w-9 h-9 rounded-full bg-surface border border-slate-900/15 dark:border-white/15 flex items-center justify-center text-ink hover:text-emerald-500 hover:border-emerald-500/40 transition-colors shadow-md"
        >
          <ArrowUpDown className="w-4 h-4" />
        </button>
      </div>

      <div className="rounded-2xl bg-elevated p-4 border border-slate-900/10 dark:border-white/[0.08] space-y-2">
        <div className="flex items-center justify-between text-xs text-ink-muted">
          <span>Buy (Estimated)</span>
          <span className="font-mono text-emerald-500">
            1 {from} = {rate.toFixed(4)} {to}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={to}
            onChange={(e) => setTo(e.target.value as CurrencyCode)}
            className="px-3 py-2 rounded-xl bg-surface border border-slate-900/10 dark:border-white/10 font-semibold text-sm text-ink"
          >
            {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <div className="flex-1 text-right font-mono text-2xl font-bold text-emerald-500">
            {formatCurrency(output, to)}
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={from === to}
        className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-emerald-500/20"
      >
        Convert {from} to {to}
      </button>
    </form>
  );
}

function NewCardModalContent() {
  const { createVirtualCard, setActiveModal } = useFinance();
  const [label, setLabel] = useState("Marketing & Ads");
  const [monthlyLimit, setMonthlyLimit] = useState("4000");
  const [finish, setFinish] = useState<CardFinish>("emerald");
  const [type, setType] = useState<VirtualCard["type"]>("Virtual Multi-Use");
  const [currency, setCurrency] = useState<CurrencyCode>("USD");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createVirtualCard({
      label,
      monthlyLimit: Math.max(250, parseFloat(monthlyLimit) || 2000),
      finish,
      type,
      currency,
    });
    setActiveModal(null);
  };

  const finishes: { id: CardFinish; label: string; swatch: string }[] = [
    { id: "obsidian", label: "Obsidian", swatch: "bg-slate-900" },
    { id: "emerald", label: "Emerald", swatch: "bg-emerald-800" },
    { id: "champagne", label: "Champagne", swatch: "bg-amber-700" },
    { id: "cobalt", label: "Cobalt", swatch: "bg-blue-900" },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
          <CreditCard className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-bold text-ink">Issue Virtual Card</h3>
          <p className="text-xs text-ink-muted">Active immediately with custom controls</p>
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-ink-secondary block mb-1.5">
          Card Label
        </label>
        <input
          type="text"
          required
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-ink-secondary block mb-1.5">
            Card Type
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as VirtualCard["type"])}
            className="w-full px-3 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink"
          >
            <option value="Virtual Multi-Use">Multi-Use Virtual</option>
            <option value="Virtual Single-Use">Single-Use Burner</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-medium text-ink-secondary block mb-1.5">
            Currency
          </label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="w-full px-3 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink"
          >
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
          </select>
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-ink-secondary block mb-1.5">
          Monthly Spending Limit
        </label>
        <input
          type="number"
          min="100"
          step="100"
          value={monthlyLimit}
          onChange={(e) => setMonthlyLimit(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 font-mono text-base font-bold text-ink"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-ink-secondary block mb-2">
          Card Finish
        </label>
        <div className="grid grid-cols-4 gap-2">
          {finishes.map((f) => (
            <button
              type="button"
              key={f.id}
              onClick={() => setFinish(f.id)}
              className={`p-2 rounded-xl border text-center transition-all ${
                finish === f.id
                  ? "border-emerald-500 bg-emerald-500/10"
                  : "border-slate-900/10 dark:border-white/10 bg-elevated"
              }`}
            >
              <div className={`w-full h-5 rounded-md ${f.swatch} mb-1.5`} />
              <span className="text-[11px] font-medium text-ink">{f.label}</span>
            </button>
          ))}
        </div>
      </div>

      <button
        type="submit"
        className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-emerald-500/20"
      >
        Issue Virtual Card
      </button>
    </form>
  );
}

function TradeModalContent({
  symbol,
  initialSide,
}: {
  symbol: string;
  initialSide: "buy" | "sell";
}) {
  const { investments, wallets, executeTrade, setActiveModal } = useFinance();
  const asset = investments.find((a) => a.symbol === symbol);
  const usdWallet = wallets.find((w) => w.currency === "USD");
  const [side, setSide] = useState<"buy" | "sell">(initialSide);
  const [usdAmount, setUsdAmount] = useState("1000");

  useEffect(() => {
    setSide(initialSide);
  }, [initialSide]);

  if (!asset) return null;
  const parsed = parseFloat(usdAmount) || 0;
  const estShares = parsed / asset.price;
  const positionValue = asset.shares * asset.price;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsed <= 0) return;
    const ok = executeTrade({ symbol, side, usdAmount: parsed });
    if (ok) setActiveModal(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
          <TrendingUp className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-bold text-ink">
            Trade {asset.symbol}
          </h3>
          <p className="text-xs text-ink-muted">
            {asset.name} • {formatCurrency(asset.price)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 p-1 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/[0.08]">
        {(["buy", "sell"] as const).map((s) => (
          <button
            type="button"
            key={s}
            onClick={() => setSide(s)}
            className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${
              side === s
                ? s === "buy"
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-rose-500 text-white"
                : "text-ink-secondary"
            }`}
          >
            {s} {asset.symbol}
          </button>
        ))}
      </div>

      <div>
        <div className="flex items-center justify-between text-xs text-ink-muted mb-1.5">
          <span>Order Amount (USD)</span>
          <span className="font-mono">
            {side === "buy"
              ? `Cash: ${formatCurrency(usdWallet?.balance || 0)}`
              : `Position: ${formatCurrency(positionValue)}`}
          </span>
        </div>
        <input
          type="number"
          step="any"
          min="10"
          required
          value={usdAmount}
          onChange={(e) => setUsdAmount(e.target.value)}
          className="w-full px-4 py-3 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 font-mono text-2xl font-bold text-ink"
        />
      </div>

      <div className="rounded-xl bg-elevated/70 p-3 flex items-center justify-between text-xs">
        <span className="text-ink-secondary">Estimated Quantity</span>
        <span className="font-mono font-semibold text-ink">
          {estShares.toFixed(4)} {asset.symbol}
        </span>
      </div>

      <button
        type="submit"
        className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${
          side === "buy"
            ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20"
            : "bg-rose-500 hover:bg-rose-400 text-white shadow-lg shadow-rose-500/20"
        }`}
      >
        Execute Market {side === "buy" ? "Buy" : "Sell"}
      </button>
    </form>
  );
}

function NewVaultModalContent() {
  const { createVault, setActiveModal } = useFinance();
  const [name, setName] = useState("Real Estate Downpayment");
  const [target, setTarget] = useState("50000");
  const [initialDeposit, setInitialDeposit] = useState("2500");
  const [accent, setAccent] = useState("#10B981");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = createVault({
      name,
      target: parseFloat(target) || 10000,
      initialDeposit: parseFloat(initialDeposit) || 0,
      accent,
    });
    if (ok) setActiveModal(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
          <Vault className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-bold text-ink">New High-Yield Vault</h3>
          <p className="text-xs text-ink-muted">4.85% APY • Daily compounding</p>
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-ink-secondary block mb-1.5">
          Vault Name
        </label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-ink-secondary block mb-1.5">
            Goal Target ($)
          </label>
          <input
            type="number"
            min="500"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 font-mono text-sm font-bold text-ink"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-ink-secondary block mb-1.5">
            Initial Deposit ($)
          </label>
          <input
            type="number"
            min="0"
            value={initialDeposit}
            onChange={(e) => setInitialDeposit(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 font-mono text-sm font-bold text-ink"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        {["#10B981", "#E2C285", "#6366F1", "#06B6D4", "#F43F5E"].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setAccent(c)}
            style={{ backgroundColor: c }}
            className={`w-7 h-7 rounded-full transition-transform ${
              accent === c ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-surface" : ""
            }`}
          />
        ))}
      </div>

      <button
        type="submit"
        className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-emerald-500/20"
      >
        Create Vault
      </button>
    </form>
  );
}

function VaultTransferModalContent({
  vaultId,
  direction,
}: {
  vaultId: string;
  direction: "deposit" | "withdraw";
}) {
  const { vaults, wallets, transferVault, setActiveModal } = useFinance();
  const vault = vaults.find((v) => v.id === vaultId);
  const usdWallet = wallets.find((w) => w.currency === "USD");
  const [amount, setAmount] = useState("1000");

  if (!vault) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (isNaN(num) || num <= 0) return;
    const ok = transferVault({ vaultId, amount: num, direction });
    if (ok) setActiveModal(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
          <Vault className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-bold text-ink">
            {direction === "deposit" ? "Deposit to Vault" : "Withdraw from Vault"}
          </h3>
          <p className="text-xs text-ink-muted">{vault.name}</p>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-xs text-ink-muted mb-1.5">
          <span>Amount (USD)</span>
          <span className="font-mono">
            {direction === "deposit"
              ? `USD Wallet: ${formatCurrency(usdWallet?.balance || 0)}`
              : `Vault Bal: ${formatCurrency(vault.current)}`}
          </span>
        </div>
        <input
          type="number"
          step="any"
          min="1"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-full px-4 py-3 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 font-mono text-2xl font-bold text-ink"
        />
      </div>

      <button
        type="submit"
        className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-all"
      >
        Confirm {direction === "deposit" ? "Deposit" : "Withdrawal"}
      </button>
    </form>
  );
}
