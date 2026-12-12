"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { NetWorthPoint, TimeRange } from "@/types/finance";
import { formatCurrency } from "@/data/mockData";

interface NetWorthChartProps {
  data: NetWorthPoint[];
  range: TimeRange;
  onRangeChange: (range: TimeRange) => void;
  currentNetWorth: number;
  privacyMode?: boolean;
}

const RANGES: TimeRange[] = ["1W", "1M", "3M", "1Y", "ALL"];

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cpX = (p0.x + p1.x) / 2;
    d += ` C ${cpX} ${p0.y}, ${cpX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function NetWorthChart({
  data,
  range,
  onRangeChange,
  currentNetWorth,
  privacyMode = false,
}: NetWorthChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  // Adjust the last point to reflect live currentNetWorth so transfers/deposits immediately animate the chart
  const adjustedData = useMemo(() => {
    if (data.length === 0) return [];
    const copy = [...data];
    copy[copy.length - 1] = {
      ...copy[copy.length - 1],
      value: Math.round(currentNetWorth),
    };
    return copy;
  }, [data, currentNetWorth]);

  const width = 680;
  const height = 210;
  const padX = 14;
  const padY = 20;

  const { coords, linePath, areaPath, deltaPct, deltaVal } = useMemo(() => {
    const values = adjustedData.map((d) => d.value);
    const min = Math.min(...values) * 0.985;
    const max = Math.max(...values) * 1.015;
    const span = max - min || 1;

    const pts = adjustedData.map((d, idx) => {
      const x =
        padX +
        (idx / Math.max(1, adjustedData.length - 1)) * (width - padX * 2);
      const y =
        height - padY - ((d.value - min) / span) * (height - padY * 2);
      return { x, y, point: d };
    });

    const line = buildSmoothPath(pts);
    const area =
      pts.length > 0
        ? `${line} L ${pts[pts.length - 1].x} ${height} L ${pts[0].x} ${height} Z`
        : "";

    const first = values[0] || 1;
    const last = values[values.length - 1] || first;
    const dVal = last - first;
    const dPct = (dVal / first) * 100;

    return {
      coords: pts,
      linePath: line,
      areaPath: area,
      deltaPct: dPct,
      deltaVal: dVal,
    };
  }, [adjustedData]);

  const activePoint =
    hoverIdx !== null && coords[hoverIdx]
      ? coords[hoverIdx]
      : coords[coords.length - 1];

  return (
    <div className="space-y-4">
      {/* Top strip: hovered info + timeframe selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span
            className={`inline-flex items-center gap-1 font-mono font-semibold px-2.5 py-1 rounded-full ${
              deltaVal >= 0
                ? "bg-emerald-500/15 text-emerald-500"
                : "bg-rose-500/15 text-rose-500"
            }`}
          >
            {deltaVal >= 0 ? "▲" : "▼"}{" "}
            {formatCurrency(deltaVal, "USD", { signed: true, masked: privacyMode })}{" "}
            ({deltaPct >= 0 ? "+" : ""}
            {deltaPct.toFixed(1)}%)
          </span>

          {activePoint && (
            <span className="text-ink-muted">
              {hoverIdx !== null ? activePoint.point.label : `Past ${range}`}:{" "}
              <span className="text-emerald-500 font-mono font-medium">
                +{formatCurrency(activePoint.point.inflow, "USD", { compact: true, masked: privacyMode })} in
              </span>{" "}
              ·{" "}
              <span className="text-ink-secondary font-mono font-medium">
                -{formatCurrency(activePoint.point.outflow, "USD", { compact: true, masked: privacyMode })} out
              </span>
            </span>
          )}
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/[0.07]">
          {RANGES.map((r) => {
            const selected = r === range;
            return (
              <button
                key={r}
                onClick={() => onRangeChange(r)}
                className={`relative px-2.5 py-1 text-[11px] font-mono font-semibold rounded-lg transition-colors ${
                  selected ? "text-ink" : "text-ink-muted hover:text-ink"
                }`}
              >
                {selected && (
                  <motion.div
                    layoutId="netWorthRangePill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-lg bg-surface shadow-sm border border-slate-900/10 dark:border-white/10"
                  />
                )}
                <span className="relative z-10">{r}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SVG Chart */}
      <div className="relative w-full h-[215px]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full overflow-visible"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="aureliaAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
              <stop offset="85%" stopColor="#10B981" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Horizontal reference grid */}
          {[0.25, 0.5, 0.75].map((ratio) => (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={height * ratio}
              y2={height * ratio}
              stroke="currentColor"
              className="text-slate-900/[0.06] dark:text-white/[0.05]"
              strokeDasharray="4 6"
            />
          ))}

          {/* Area fill */}
          <motion.path
            key={`area-${range}`}
            d={areaPath}
            fill="url(#aureliaAreaGrad)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45 }}
          />

          {/* Main curve */}
          <motion.path
            key={`line-${range}`}
            d={linePath}
            fill="none"
            stroke="#10B981"
            strokeWidth={2.5}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />

          {/* Interactive vertical scrub line + dot */}
          {activePoint && (
            <g>
              <line
                x1={activePoint.x}
                x2={activePoint.x}
                y1={padY}
                y2={height - 4}
                stroke="#10B981"
                strokeOpacity={0.35}
                strokeWidth={1.25}
                strokeDasharray="3 3"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r={9}
                fill="#10B981"
                fillOpacity={0.18}
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r={4.5}
                fill="#10B981"
                stroke="#0f1117"
                strokeWidth={2}
              />
            </g>
          )}

          {/* Invisible hover columns */}
          {coords.map((pt, idx) => {
            const colWidth = (width - padX * 2) / Math.max(1, coords.length);
            return (
              <rect
                key={pt.point.label}
                x={Math.max(0, pt.x - colWidth / 2)}
                y={0}
                width={colWidth}
                height={height}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(idx)}
              />
            );
          })}
        </svg>

        {/* Floating hover pill */}
        {hoverIdx !== null && activePoint && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              left: `${Math.min(78, Math.max(8, (activePoint.x / width) * 100 - 10))}%`,
            }}
            className="pointer-events-none absolute top-1 glass-panel rounded-xl px-3 py-1.5 shadow-lg"
          >
            <p className="text-[10px] text-ink-muted">{activePoint.point.label}</p>
            <p className="font-mono text-xs font-bold text-ink">
              {formatCurrency(activePoint.point.value, "USD", {
                masked: privacyMode,
              })}
            </p>
          </motion.div>
        )}
      </div>

      {/* X-axis labels */}
      <div className="flex items-center justify-between px-2 text-[11px] font-mono text-ink-muted">
        {adjustedData.map((pt) => (
          <span key={pt.label}>{pt.label}</span>
        ))}
      </div>
    </div>
  );
}
