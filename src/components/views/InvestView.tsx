"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Radio, ArrowUpRight } from "lucide-react";
import { useFinance } from "@/context/FinanceContext";
import { InvestmentAsset } from "@/types/finance";
import { formatCurrency } from "@/data/mockData";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { Sparkline } from "@/components/charts/Sparkline";

const CLASSES: ("All" | InvestmentAsset["assetClass"])[] = [
  "All",
  "Equity",
  "ETF",
  "Treasury",
  "Crypto",
];

const CLASS_COLORS: Record<InvestmentAsset["assetClass"], string> = {
  ETF: "#10B981",
  Treasury: "#E2C285",
  Equity: "#6366F1",
  Crypto: "#06B6D4",
};

export function InvestView() {
  const {
    investments,
    wallets,
    totalInvestmentsUsd,
    privacyMode,
    liveTicker,
    toggleLiveTicker,
    setActiveModal,
  } = useFinance();

  const [filterClass, setFilterClass] =
    useState<"All" | InvestmentAsset["assetClass"]>("All");

  const usdCash = wallets.find((w) => w.currency === "USD")?.balance || 0;

  const { totalCostBasis, totalPnl, totalPnlPct, allocation } = useMemo(() => {
    const cost = investments.reduce((s, a) => s + a.shares * a.avgCost, 0);
    const val = investments.reduce((s, a) => s + a.shares * a.price, 0);
    const pnl = val - cost;
    const pct = cost > 0 ? (pnl / cost) * 100 : 0;

    const byClass: Record<InvestmentAsset["assetClass"], number> = {
      ETF: 0,
      Treasury: 0,
      Equity: 0,
      Crypto: 0,
    };
    investments.forEach((a) => {
      byClass[a.assetClass] += a.shares * a.price;
    });

    const alloc = (
      Object.entries(byClass) as [InvestmentAsset["assetClass"], number][]
    ).map(([cls, amount]) => ({
      cls,
      amount,
      pct: val > 0 ? (amount / val) * 100 : 0,
      color: CLASS_COLORS[cls],
    }));

    return {
      totalCostBasis: cost,
      totalPnl: pnl,
      totalPnlPct: pct,
      allocation: alloc,
    };
  }, [investments]);

  const visibleAssets = useMemo(
    () =>
      filterClass === "All"
        ? investments
        : investments.filter((a) => a.assetClass === filterClass),
    [investments, filterClass]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-500">
            Aurelia Brokerage & Treasury Bills
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
            Investments Portfolio
          </h1>
        </div>

        <button
          onClick={toggleLiveTicker}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors self-start sm:self-auto ${
            liveTicker
              ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
              : "surface-card text-ink-secondary"
          }`}
        >
          <Radio className={`w-3.5 h-3.5 ${liveTicker ? "animate-pulse" : ""}`} />
          {liveTicker ? "Live Market Feed Active" : "Resume Live Quotes"}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="surface-card rounded-3xl p-5">
          <p className="text-xs font-medium text-ink-secondary">
            Total Portfolio Value
          </p>
          <div className="text-3xl font-extrabold text-ink mt-1.5">
            <AnimatedNumber value={totalInvestmentsUsd} masked={privacyMode} />
          </div>
          <p className="text-xs text-ink-muted mt-2">
            Cost basis:{" "}
            <span className="font-mono">
              {formatCurrency(totalCostBasis, "USD", { masked: privacyMode })}
            </span>
          </p>
        </div>

        <div className="surface-card rounded-3xl p-5">
          <p className="text-xs font-medium text-ink-secondary">
            Total Unrealized Return
          </p>
          <div
            className={`text-3xl font-extrabold mt-1.5 ${
              totalPnl >= 0 ? "text-emerald-500" : "text-rose-500"
            }`}
          >
            <AnimatedNumber
              value={totalPnl}
              signed
              masked={privacyMode}
            />
          </div>
          <div className="mt-2 inline-flex items-center gap-1 text-xs font-mono font-semibold text-emerald-500">
            <TrendingUp className="w-3.5 h-3.5" />
            +{totalPnlPct.toFixed(2)}% all-time gain
          </div>
        </div>

        <div className="surface-card rounded-3xl p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-ink-secondary">
              Available Buying Power (USD)
            </p>
            <div className="text-3xl font-extrabold text-ink mt-1.5">
              <AnimatedNumber value={usdCash} masked={privacyMode} />
            </div>
          </div>
          <button
            onClick={() => setActiveModal({ type: "deposit", currency: "USD" })}
            className="mt-2 text-xs font-semibold text-emerald-500 hover:underline inline-flex items-center gap-1 self-start"
          >
            Deposit instant buying power <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Allocation Bar */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-ink">Asset Class Allocation</h2>
          <span className="text-xs text-ink-muted">Real-time weighted</span>
        </div>

        <div className="h-3.5 rounded-full bg-elevated overflow-hidden flex gap-0.5">
          {allocation.map((item) => (
            <motion.div
              key={item.cls}
              initial={{ width: 0 }}
              animate={{ width: `${item.pct}%` }}
              transition={{ duration: 0.6 }}
              style={{ backgroundColor: item.color }}
              className="h-full first:rounded-l-full last:rounded-r-full"
              title={`${item.cls}: ${item.pct.toFixed(1)}%`}
            />
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {allocation.map((item) => (
            <div
              key={item.cls}
              className="rounded-2xl bg-elevated/60 px-3.5 py-2.5 flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-xs font-semibold text-ink">{item.cls}</span>
              </div>
              <span className="font-mono text-xs font-bold text-ink-secondary">
                {item.pct.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Holdings Table */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-ink">Positions & Market Execution</h2>
          <div className="flex flex-wrap gap-1.5">
            {CLASSES.map((c) => (
              <button
                key={c}
                onClick={() => setFilterClass(c)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  filterClass === c
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-elevated text-ink-secondary hover:text-ink"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-900/10 dark:border-white/[0.07] text-[11px] uppercase tracking-wider text-ink-muted">
                <th className="pb-3 font-semibold">Asset</th>
                <th className="pb-3 font-semibold">Trend</th>
                <th className="pb-3 font-semibold text-right">Last Price</th>
                <th className="pb-3 font-semibold text-right">24h</th>
                <th className="pb-3 font-semibold text-right">Holdings</th>
                <th className="pb-3 font-semibold text-right">Market Value</th>
                <th className="pb-3 font-semibold text-right">Trade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/5 dark:divide-white/[0.06] text-sm">
              {visibleAssets.map((asset) => {
                const posValue = asset.shares * asset.price;
                const posPnl = posValue - asset.shares * asset.avgCost;
                const positive = asset.change24h >= 0;
                return (
                  <tr
                    key={asset.id}
                    className="hover:bg-elevated/50 transition-colors"
                  >
                    <td className="py-3.5 pr-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 flex items-center justify-center font-mono text-xs font-bold text-ink">
                          {asset.symbol}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-ink">{asset.name}</p>
                            {asset.yieldApy && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">
                                {asset.yieldApy}% APY
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-ink-muted">
                            {asset.assetClass}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-3">
                      <Sparkline data={asset.sparkline} positive={positive} />
                    </td>
                    <td className="py-3.5 text-right font-mono font-semibold text-ink">
                      {formatCurrency(asset.price)}
                    </td>
                    <td className="py-3.5 text-right">
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-xs font-semibold px-2 py-0.5 rounded-lg ${
                          positive
                            ? "bg-emerald-500/15 text-emerald-500"
                            : "bg-rose-500/15 text-rose-500"
                        }`}
                      >
                        {positive ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : (
                          <TrendingDown className="w-3 h-3" />
                        )}
                        {positive ? "+" : ""}
                        {asset.change24h.toFixed(2)}%
                      </span>
                    </td>
                    <td className="py-3.5 text-right font-mono text-xs text-ink-secondary">
                      {privacyMode ? "••••" : asset.shares.toFixed(asset.assetClass === "Crypto" ? 4 : 2)}{" "}
                      units
                    </td>
                    <td className="py-3.5 text-right">
                      <p className="font-mono font-bold text-ink">
                        {formatCurrency(posValue, "USD", { masked: privacyMode })}
                      </p>
                      <p
                        className={`font-mono text-[11px] ${
                          posPnl >= 0 ? "text-emerald-500" : "text-rose-500"
                        }`}
                      >
                        {formatCurrency(posPnl, "USD", {
                          signed: true,
                          masked: privacyMode,
                        })}
                      </p>
                    </td>
                    <td className="py-3.5 text-right pl-3">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() =>
                            setActiveModal({
                              type: "trade",
                              symbol: asset.symbol,
                              side: "buy",
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors"
                        >
                          Buy
                        </button>
                        <button
                          onClick={() =>
                            setActiveModal({
                              type: "trade",
                              symbol: asset.symbol,
                              side: "sell",
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-elevated hover:bg-rose-500/20 hover:text-rose-400 text-ink font-semibold text-xs transition-colors border border-slate-900/10 dark:border-white/10"
                        >
                          Sell
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </motion.div>
  );
}
