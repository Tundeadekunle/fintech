export type CurrencyCode = "USD" | "EUR" | "GBP" | "JPY" | "CHF" | "CAD";

export type NavTab =
  | "overview"
  | "transfers"
  | "cards"
  | "invest"
  | "analytics"
  | "transactions"
  | "security";

export type TransactionCategory =
  | "Income"
  | "Dining"
  | "Travel"
  | "Software"
  | "Shopping"
  | "Housing"
  | "Transfer"
  | "Investment"
  | "FX Exchange"
  | "Utilities";

export type TransactionStatus = "completed" | "pending" | "declined";

export type TransactionType = "credit" | "debit" | "fx" | "investment";

export interface WalletAccount {
  id: string;
  currency: CurrencyCode;
  name: string;
  symbol: string;
  flag: string;
  balance: number;
  ibanOrAccount: string;
  routingCode: string;
  apy?: number;
  monthlyDelta: number;
}

export interface Transaction {
  id: string;
  merchant: string;
  subtitle: string;
  category: TransactionCategory;
  type: TransactionType;
  amount: number; // positive for credit, negative for debit
  currency: CurrencyCode;
  usdEquivalent: number;
  date: string; // ISO date string
  status: TransactionStatus;
  cardLast4?: string;
  location?: string;
  note?: string;
  fxDetails?: {
    fromCurrency: CurrencyCode;
    toCurrency: CurrencyCode;
    fromAmount: number;
    toAmount: number;
    rate: number;
  };
}

export type CardFinish = "obsidian" | "emerald" | "champagne" | "cobalt";

export interface VirtualCard {
  id: string;
  label: string;
  holderName: string;
  number: string; // 16 digits
  last4: string;
  expiry: string;
  cvv: string;
  network: "VISA" | "MASTERCARD";
  type: "Physical Metal" | "Virtual Multi-Use" | "Virtual Single-Use";
  finish: CardFinish;
  frozen: boolean;
  monthlyLimit: number;
  monthlySpent: number;
  currency: CurrencyCode;
  settings: {
    contactless: boolean;
    onlinePayments: boolean;
    international: boolean;
    atmWithdrawals: boolean;
  };
}

export interface Recipient {
  id: string;
  name: string;
  handle: string;
  bank: string;
  currency: CurrencyCode;
  initials: string;
  accent: string;
  lastSent?: string;
}

export interface InvestmentAsset {
  id: string;
  symbol: string;
  name: string;
  assetClass: "Equity" | "ETF" | "Treasury" | "Crypto";
  price: number;
  change24h: number; // percentage
  shares: number;
  avgCost: number;
  sparkline: number[];
  yieldApy?: number;
}

export interface BudgetItem {
  id: string;
  category: TransactionCategory;
  limit: number;
  spent: number;
  color: string;
}

export interface SavingsVault {
  id: string;
  name: string;
  emoji: string;
  target: number;
  current: number;
  apy: number;
  accent: string;
  autoSaveMonthly: number;
}

export interface ScheduledPayment {
  id: string;
  recipientName: string;
  category: TransactionCategory;
  amount: number;
  currency: CurrencyCode;
  frequency: "Weekly" | "Bi-weekly" | "Monthly";
  nextDate: string;
  active: boolean;
}

export interface NetWorthPoint {
  label: string;
  value: number;
  inflow: number;
  outflow: number;
}

export type TimeRange = "1W" | "1M" | "3M" | "1Y" | "ALL";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "info" | "warning" | "error";
}

export type ActiveModal =
  | null
  | { type: "send"; recipientId?: string }
  | { type: "deposit"; currency?: CurrencyCode }
  | { type: "fx"; from?: CurrencyCode; to?: CurrencyCode }
  | { type: "newCard" }
  | { type: "trade"; symbol: string; side: "buy" | "sell" }
  | { type: "newVault" }
  | { type: "vaultTransfer"; vaultId: string; direction: "deposit" | "withdraw" };
