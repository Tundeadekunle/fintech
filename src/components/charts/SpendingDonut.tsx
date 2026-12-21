"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { BudgetItem } from "@/types/finance";
import { formatCurrency } from "@/data/mockData";

interface SpendingDonutProps {
  budgets: BudgetItem[];
  privacyMode?: boolean;
}

export function SpendingDonut({
  budgets,
  privacyMode = false,
}: SpendingDonutProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const total = budgets.reduce((s, b) => s + b.spent, 0) || 1;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const segments = budgets.reduce<
    Array<BudgetItem & { fraction: number; length: number; offset: number }>
  >((acc, b) => {
    const fraction = b.spent / total;
    const length = fraction * circumference;
    const prev = acc[acc.length - 1];
    const offset = prev ? prev.offset + prev.length : 0;
    acc.push({ ...b, fraction, length, offset });
    return acc;
  }, []);

  const active = segments.find((s) => s.id === hoveredId);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-40 h-40 shrink-0">
        <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-slate-900/5 dark:text-white/5"
            strokeWidth={16}
          />
          {segments.map((seg) => {
            const isHovered = hoveredId === seg.id;
            return (
              <motion.circle
                key={seg.id}
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHovered ? 20 : 15}
                strokeDasharray={`${Math.max(0, seg.length - 2.5)} ${circumference}`}
                strokeDashoffset={-seg.offset}
                strokeLinecap="round"
                initial={{ opacity: 0 }}
                animate={{
                  opacity: hoveredId && !isHovered ? 0.35 : 1,
                }}
                transition={{ duration: 0.25 }}
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredId(seg.id)}
                onMouseLeave={() => setHoveredId(null)}
              />
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <span className="text-[10px] uppercase tracking-wider text-ink-muted font-medium truncate max-w-full">
            {active ? active.category : "Total Spend"}
          </span>
          <span className="font-mono text-sm font-bold text-ink mt-0.5">
            {formatCurrency(active ? active.spent : total, "USD", {
              compact: true,
              masked: privacyMode,
            })}
          </span>
          {active && (
            <span className="text-[10px] font-mono text-emerald-500">
              {(active.fraction * 100).toFixed(0)}%
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {segments.map((seg) => (
          <div
            key={seg.id}
            onMouseEnter={() => setHoveredId(seg.id)}
            onMouseLeave={() => setHoveredId(null)}
            className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer ${
              hoveredId === seg.id ? "bg-elevated" : ""
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="font-medium text-ink">{seg.category}</span>
            </div>
            <div className="flex items-center gap-2.5 font-mono">
              <span className="text-ink-muted">
                {(seg.fraction * 100).toFixed(0)}%
              </span>
              <span className="font-semibold text-ink">
                {formatCurrency(seg.spent, "USD", { masked: privacyMode })}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
