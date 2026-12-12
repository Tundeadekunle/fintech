"use client";

import { useEffect, useState } from "react";
import { useSpring } from "framer-motion";
import { CurrencyCode } from "@/types/finance";
import { formatCurrency } from "@/data/mockData";

interface AnimatedNumberProps {
  value: number;
  currency?: CurrencyCode;
  masked?: boolean;
  signed?: boolean;
  compact?: boolean;
  className?: string;
}

export function AnimatedNumber({
  value,
  currency = "USD",
  masked = false,
  signed = false,
  compact = false,
  className = "",
}: AnimatedNumberProps) {
  const spring = useSpring(value, {
    stiffness: 110,
    damping: 22,
    mass: 0.6,
  });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    return spring.on("change", (latest) => {
      setDisplay(latest);
    });
  }, [spring]);

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {formatCurrency(display, currency, { masked, signed, compact })}
    </span>
  );
}
