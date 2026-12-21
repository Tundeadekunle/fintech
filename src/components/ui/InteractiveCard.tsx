"use client";

import React, { useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  AnimatePresence,
} from "framer-motion";
import { Copy, Check, Snowflake, Wifi, RotateCw } from "lucide-react";
import { CardFinish, VirtualCard } from "@/types/finance";
import { formatCurrency } from "@/data/mockData";

const FINISH_STYLES: Record<
  CardFinish,
  { bg: string; border: string; accent: string; chip: string }
> = {
  obsidian: {
    bg: "bg-gradient-to-br from-[#1b1f2a] via-[#0d0f14] to-[#050608]",
    border: "border-white/15",
    accent: "text-[#E2C285]",
    chip: "from-[#f0d8a8] via-[#caa35d] to-[#9b7635]",
  },
  emerald: {
    bg: "bg-gradient-to-br from-[#0f3d32] via-[#08241e] to-[#041411]",
    border: "border-emerald-400/25",
    accent: "text-emerald-300",
    chip: "from-emerald-200 via-emerald-400 to-teal-700",
  },
  champagne: {
    bg: "bg-gradient-to-br from-[#3f3422] via-[#241d13] to-[#120e09]",
    border: "border-[#E2C285]/30",
    accent: "text-[#f3dab0]",
    chip: "from-[#fff1d0] via-[#e2c285] to-[#9f7d41]",
  },
  cobalt: {
    bg: "bg-gradient-to-br from-[#162749] via-[#0d162c] to-[#070b18]",
    border: "border-sky-400/25",
    accent: "text-sky-300",
    chip: "from-sky-200 via-blue-400 to-indigo-700",
  },
};

interface InteractiveCardProps {
  card: VirtualCard;
  compact?: boolean;
  onSelect?: () => void;
  selected?: boolean;
  privacyMode?: boolean;
}

export function InteractiveCard({
  card,
  compact = false,
  onSelect,
  selected = false,
  privacyMode = false,
}: InteractiveCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const rotateX = useSpring(useTransform(mouseY, [0, 1], [10, -10]), {
    stiffness: 220,
    damping: 24,
  });
  const rotateY = useSpring(useTransform(mouseX, [0, 1], [-12, 12]), {
    stiffness: 220,
    damping: 24,
  });

  const glareX = useTransform(mouseX, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(mouseY, [0, 1], ["0%", "100%"]);

  const style = FINISH_STYLES[card.finish];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width);
    mouseY.set((e.clientY - rect.top) / rect.height);
  };

  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  const copyValue = (e: React.MouseEvent, text: string, field: string) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const formattedNumber = card.number.replace(/(.{4})/g, "$1 ").trim();
  const maskedNumber = `••••  ••••  ••••  ${card.last4}`;

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => {
        if (onSelect) onSelect();
        else setFlipped((f) => !f);
      }}
      className={`perspective-1000 cursor-pointer select-none ${
        compact ? "w-full aspect-[1.586/1]" : "w-full max-w-[400px] aspect-[1.586/1]"
      }`}
    >
      <motion.div
        style={{ rotateX, rotateY }}
        className={`relative w-full h-full preserve-3d rounded-[22px] transition-shadow duration-300 ${
          selected ? "ring-2 ring-emerald-400/70 ring-offset-2 ring-offset-canvas" : ""
        }`}
      >
        <motion.div
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 22 }}
          className="relative w-full h-full preserve-3d"
        >
        {/* FRONT FACE */}
        <div
          className={`absolute inset-0 backface-hidden rounded-[22px] ${style.bg} border ${style.border} p-5 sm:p-6 flex flex-col justify-between overflow-hidden shadow-2xl shadow-black/40 ${
            flipped ? "pointer-events-none" : ""
          }`}
        >
          {/* Subtle metallic radial sheen */}
          <motion.div
            style={{
              background: `radial-gradient(circle at ${glareX.get()} ${glareY.get()}, rgba(255,255,255,0.16), transparent 60%)`,
            }}
            className="pointer-events-none absolute inset-0 opacity-60 mix-blend-overlay"
          />

          {/* Decorative geometric lines */}
          <svg
            className="pointer-events-none absolute -right-10 -bottom-10 w-64 h-64 opacity-[0.07]"
            viewBox="0 0 200 200"
            fill="none"
          >
            <circle cx="100" cy="100" r="90" stroke="white" strokeWidth="1" />
            <circle cx="100" cy="100" r="65" stroke="white" strokeWidth="1" />
            <circle cx="100" cy="100" r="40" stroke="white" strokeWidth="1" />
          </svg>

          {/* Header row */}
          <div className="relative z-10 flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center">
                <span className={`text-xs font-bold tracking-tighter ${style.accent}`}>
                  AU
                </span>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-white/90 font-semibold leading-none">
                  Aurelia
                </p>
                <p className="text-[10px] text-white/50 mt-0.5">{card.type}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!compact && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFlipped((f) => !f);
                  }}
                  title="Flip card to reveal details"
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/75 transition-colors"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              )}
              <Wifi className="w-4 h-4 text-white/50 rotate-90" />
            </div>
          </div>

          {/* Chip + Label */}
          <div className="relative z-10 flex items-center justify-between my-auto">
            <div
              className={`w-10 h-7 rounded-md bg-gradient-to-br ${style.chip} border border-black/20 shadow-inner relative overflow-hidden`}
            >
              <div className="absolute inset-x-0 top-1/2 h-px bg-black/25" />
              <div className="absolute inset-y-0 left-1/3 w-px bg-black/25" />
              <div className="absolute inset-y-0 right-1/3 w-px bg-black/25" />
            </div>
            <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/10 text-white/80 backdrop-blur-sm">
              {card.label}
            </span>
          </div>

          {/* Card Number & Footer */}
          <div className="relative z-10 space-y-2.5">
            <p className="font-mono text-sm sm:text-[17px] tracking-[0.18em] text-white/95 font-medium">
              {maskedNumber}
            </p>
            <div className="flex items-end justify-between text-white/80">
              <div>
                <p className="text-[9px] uppercase tracking-widest text-white/40">
                  Cardholder
                </p>
                <p className="text-xs font-semibold tracking-wider text-white/90">
                  {card.holderName}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[9px] uppercase tracking-widest text-white/40">
                  Monthly Spend
                </p>
                <p className="text-xs font-mono font-semibold text-white/95">
                  {formatCurrency(card.monthlySpent, card.currency, {
                    masked: privacyMode,
                  })}
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs font-black italic tracking-widest text-white/90">
                  {card.network}
                </span>
              </div>
            </div>
          </div>

          {/* FROZEN OVERLAY */}
          <AnimatePresence>
            {card.frozen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-20 bg-sky-950/65 backdrop-blur-[5px] flex flex-col items-center justify-center gap-2 border border-sky-300/30 rounded-[22px]"
              >
                <div className="w-11 h-11 rounded-full bg-sky-400/20 border border-sky-300/40 flex items-center justify-center">
                  <Snowflake className="w-5 h-5 text-sky-200" />
                </div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-100">
                  Card Frozen
                </p>
                <p className="text-[11px] text-sky-200/75">
                  Spending temporarily paused
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* BACK FACE (REVEAL DETAILS) */}
        <div
          className={`absolute inset-0 backface-hidden rotate-y-180 rounded-[22px] ${style.bg} border ${style.border} p-5 sm:p-6 flex flex-col justify-between overflow-hidden shadow-2xl shadow-black/40 ${
            flipped ? "" : "pointer-events-none"
          }`}
        >
          <div className="-mx-6 -mt-1 h-9 bg-black/75 border-y border-white/10 flex items-center justify-end px-6">
            <span className="text-[10px] tracking-[0.2em] text-white/40 uppercase">
              Aurelia Private Vault
            </span>
          </div>

          <div className="space-y-3 my-auto">
            <div className="bg-white/[0.06] border border-white/10 rounded-xl p-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-white/45">
                  Card Number
                </p>
                <p className="font-mono text-sm text-white tracking-wider mt-0.5">
                  {privacyMode ? maskedNumber : formattedNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => copyValue(e, card.number, "number")}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Copy card number"
              >
                {copiedField === "number" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-white/[0.06] border border-white/10 rounded-xl p-2.5 flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/45">
                    Expires
                  </p>
                  <p className="font-mono text-sm text-white mt-0.5">
                    {card.expiry}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => copyValue(e, card.expiry, "expiry")}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  {copiedField === "expiry" ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>

              <div className="bg-white/[0.06] border border-white/10 rounded-xl p-2.5 flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-white/45">
                    CVV
                  </p>
                  <p className="font-mono text-sm text-white mt-0.5">
                    {privacyMode ? "•••" : card.cvv}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => copyValue(e, card.cvv, "cvv")}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  {copiedField === "cvv" ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-white/50">
            <span>Protected by Aurelia 3DS</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setFlipped(false);
              }}
              className="text-white/80 hover:text-white font-medium flex items-center gap-1"
            >
              <RotateCw className="w-3 h-3" /> Flip front
            </button>
          </div>
        </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
