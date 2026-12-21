import { describe, expect, it } from "vitest";
import {
  convertAmount,
  CURRENCY_META,
  formatCurrency,
  FX_RATES_FROM_USD,
  getFxRate,
  INITIAL_BUDGETS,
  INITIAL_CARDS,
  INITIAL_INVESTMENTS,
  INITIAL_RECIPIENTS,
  INITIAL_SCHEDULED,
  INITIAL_TRANSACTIONS,
  INITIAL_VAULTS,
  INITIAL_WALLETS,
  MONTHLY_CASHFLOW,
  NET_WORTH_SERIES,
} from "@/data/mockData";
import type { CurrencyCode, TimeRange } from "@/types/finance";

describe("mockData currency utilities", () => {
  it("returns exact same amount when converting between identical currencies", () => {
    expect(convertAmount(1234.56, "USD", "USD")).toBe(1234.56);
    expect(convertAmount(50000, "JPY", "JPY")).toBe(50000);
  });

  it("converts accurately across USD and non-USD currency pairs", () => {
    const usdToEur = convertAmount(1000, "USD", "EUR");
    expect(usdToEur).toBeCloseTo(1000 * FX_RATES_FROM_USD.EUR, 6);

    const roundTrip = convertAmount(usdToEur, "EUR", "USD");
    expect(roundTrip).toBeCloseTo(1000, 6);

    const gbpToJpy = convertAmount(500, "GBP", "JPY");
    const expected = (500 / FX_RATES_FROM_USD.GBP) * FX_RATES_FROM_USD.JPY;
    expect(gbpToJpy).toBeCloseTo(expected, 6);
  });

  it("computes symmetric FX rates", () => {
    const currencies: CurrencyCode[] = ["USD", "EUR", "GBP", "JPY", "CHF", "CAD"];
    for (const c of currencies) {
      expect(getFxRate(c, c)).toBe(1);
    }
    expect(getFxRate("USD", "EUR") * getFxRate("EUR", "USD")).toBeCloseTo(1, 10);
    expect(getFxRate("GBP", "CHF") * getFxRate("CHF", "GBP")).toBeCloseTo(1, 10);
  });

  it("formats currency values with proper symbols, decimals, signs, compact and masked modes", () => {
    expect(formatCurrency(64820.5, "USD")).toBe("$64,820.50");
    expect(formatCurrency(18450.25, "EUR")).toBe("€18,450.25");
    expect(formatCurrency(11290.8, "GBP")).toBe("£11,290.80");
    expect(formatCurrency(1485000, "JPY")).toBe("¥1,485,000");
    expect(formatCurrency(250, "CHF")).toBe("CHF 250.00");
    expect(formatCurrency(99.5, "CAD")).toBe("C$99.50");

    expect(formatCurrency(-486.4, "USD")).toBe("-$486.40");
    expect(formatCurrency(412.85, "USD", { signed: true })).toBe("+$412.85");
    expect(formatCurrency(-412.85, "USD", { signed: true })).toBe("-$412.85");
    expect(formatCurrency(0, "USD", { signed: true })).toBe("$0.00");

    expect(formatCurrency(348240, "USD", { compact: true })).toBe("$348.2K");
    expect(formatCurrency(1500000, "USD", { compact: true })).toBe("$1.5M");
    expect(formatCurrency(500, "USD", { compact: true })).toBe("$500.00");

    expect(formatCurrency(99999, "USD", { masked: true })).toBe("$••••••");
    expect(formatCurrency(99999, "EUR", { masked: true })).toBe("€••••••");
    expect(formatCurrency(99999, "JPY", { masked: true })).toBe("¥••••••");
  });

  it("provides consistent, populated initial financial datasets", () => {
    expect(Object.keys(CURRENCY_META)).toHaveLength(6);
    expect(INITIAL_WALLETS.length).toBeGreaterThanOrEqual(4);
    expect(INITIAL_CARDS.length).toBeGreaterThanOrEqual(3);
    expect(INITIAL_RECIPIENTS.length).toBeGreaterThanOrEqual(5);
    expect(INITIAL_TRANSACTIONS.length).toBeGreaterThanOrEqual(10);
    expect(INITIAL_INVESTMENTS.length).toBeGreaterThanOrEqual(6);
    expect(INITIAL_BUDGETS.length).toBeGreaterThanOrEqual(5);
    expect(INITIAL_VAULTS.length).toBeGreaterThanOrEqual(4);
    expect(INITIAL_SCHEDULED.length).toBeGreaterThanOrEqual(4);
    expect(MONTHLY_CASHFLOW).toHaveLength(6);

    const ranges: TimeRange[] = ["1W", "1M", "3M", "1Y", "ALL"];
    for (const r of ranges) {
      expect(NET_WORTH_SERIES[r].length).toBeGreaterThanOrEqual(5);
    }
  });
});
