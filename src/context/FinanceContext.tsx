"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type { AuthUser } from "@/types/auth";
import {
  ActiveModal,
  BudgetItem,
  CardFinish,
  CurrencyCode,
  InvestmentAsset,
  NavTab,
  Recipient,
  SavingsVault,
  ScheduledPayment,
  ToastMessage,
  Transaction,
  TransactionCategory,
  VirtualCard,
  WalletAccount,
} from "@/types/finance";
import {
  convertAmount,
  CURRENCY_META,
  formatCurrency,
  getFxRate,
  INITIAL_BUDGETS,
  INITIAL_CARDS,
  INITIAL_INVESTMENTS,
  INITIAL_RECIPIENTS,
  INITIAL_SCHEDULED,
  INITIAL_TRANSACTIONS,
  INITIAL_VAULTS,
  INITIAL_WALLETS,
} from "@/data/mockData";

const STORAGE_KEY_PREFIX = "aurelia_fintech_state_v1";

const DEFAULT_USER: AuthUser = {
  id: "usr-elena",
  name: "Elena Vance",
  email: "elena.vance@aurelia.finance",
  initials: "EV",
  tier: "Private Client",
  accountSuffix: "8842",
};

function personalizeCards(holderName: string): VirtualCard[] {
  const upper = holderName.toUpperCase();
  return INITIAL_CARDS.map((card) => ({ ...card, holderName: upper }));
}

interface PersistedState {
  wallets: WalletAccount[];
  transactions: Transaction[];
  cards: VirtualCard[];
  recipients: Recipient[];
  investments: InvestmentAsset[];
  budgets: BudgetItem[];
  vaults: SavingsVault[];
  scheduled: ScheduledPayment[];
}

interface FinanceContextValue {
  user: AuthUser;
  signingOut: boolean;
  signOut: () => Promise<void>;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  theme: "dark" | "light";
  toggleTheme: () => void;
  privacyMode: boolean;
  togglePrivacyMode: () => void;
  liveTicker: boolean;
  toggleLiveTicker: () => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  activeModal: ActiveModal;
  setActiveModal: (modal: ActiveModal) => void;
  selectedTransaction: Transaction | null;
  setSelectedTransaction: (tx: Transaction | null) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;

  // Financial state
  wallets: WalletAccount[];
  transactions: Transaction[];
  cards: VirtualCard[];
  recipients: Recipient[];
  investments: InvestmentAsset[];
  budgets: BudgetItem[];
  vaults: SavingsVault[];
  scheduled: ScheduledPayment[];

  // Computed totals (in USD)
  totalCashUsd: number;
  totalInvestmentsUsd: number;
  totalVaultsUsd: number;
  totalNetWorthUsd: number;
  monthlyIncomeUsd: number;
  monthlyExpenseUsd: number;

  // Actions
  sendMoney: (params: {
    recipientId: string;
    amount: number;
    currency: CurrencyCode;
    note?: string;
    category?: TransactionCategory;
  }) => boolean;
  addFunds: (params: {
    amount: number;
    currency: CurrencyCode;
    source: string;
  }) => void;
  convertCurrency: (params: {
    from: CurrencyCode;
    to: CurrencyCode;
    amount: number;
  }) => boolean;
  toggleCardFreeze: (cardId: string) => void;
  updateCardLimit: (cardId: string, limit: number) => void;
  toggleCardSetting: (
    cardId: string,
    setting: keyof VirtualCard["settings"]
  ) => void;
  createVirtualCard: (params: {
    label: string;
    monthlyLimit: number;
    finish: CardFinish;
    type: VirtualCard["type"];
    currency: CurrencyCode;
  }) => void;
  executeTrade: (params: {
    symbol: string;
    side: "buy" | "sell";
    usdAmount: number;
  }) => boolean;
  updateBudgetLimit: (budgetId: string, limit: number) => void;
  transferVault: (params: {
    vaultId: string;
    amount: number;
    direction: "deposit" | "withdraw";
  }) => boolean;
  createVault: (params: {
    name: string;
    target: number;
    initialDeposit: number;
    accent: string;
  }) => boolean;
  toggleScheduledPayment: (id: string) => void;
  updateTransactionDetails: (
    txId: string,
    updates: { note?: string; category?: TransactionCategory }
  ) => void;
  addRecipient: (recipient: Omit<Recipient, "id" | "initials" | "accent">) => Recipient;
  resetDemoData: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

export function FinanceProvider({
  children,
  user = DEFAULT_USER,
  initialTab = "overview",
}: {
  children: React.ReactNode;
  user?: AuthUser;
  initialTab?: NavTab;
}) {
  const router = useRouter();
  const storageKey = `${STORAGE_KEY_PREFIX}_${user.id}`;
  const [signingOut, setSigningOut] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>(initialTab);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [privacyMode, setPrivacyMode] = useState(false);
  const [liveTicker, setLiveTicker] = useState(true);
  const [commandOpen, setCommandOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [wallets, setWallets] = useState<WalletAccount[]>(INITIAL_WALLETS);
  const [transactions, setTransactions] =
    useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [cards, setCards] = useState<VirtualCard[]>(() =>
    personalizeCards(user.name)
  );
  const [recipients, setRecipients] = useState<Recipient[]>(INITIAL_RECIPIENTS);
  const [investments, setInvestments] =
    useState<InvestmentAsset[]>(INITIAL_INVESTMENTS);
  const [budgets, setBudgets] = useState<BudgetItem[]>(INITIAL_BUDGETS);
  const [vaults, setVaults] = useState<SavingsVault[]>(INITIAL_VAULTS);
  const [scheduled, setScheduled] =
    useState<ScheduledPayment[]>(INITIAL_SCHEDULED);

  // Hydrate from localStorage safely after mount
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = window.localStorage.getItem(storageKey);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<PersistedState>;
          if (parsed.wallets) setWallets(parsed.wallets);
          if (parsed.transactions) setTransactions(parsed.transactions);
          if (parsed.cards) setCards(parsed.cards);
          if (parsed.recipients) setRecipients(parsed.recipients);
          if (parsed.investments) setInvestments(parsed.investments);
          if (parsed.budgets) setBudgets(parsed.budgets);
          if (parsed.vaults) setVaults(parsed.vaults);
          if (parsed.scheduled) setScheduled(parsed.scheduled);
        }
        const savedTheme = window.localStorage.getItem("aurelia_theme");
        if (savedTheme === "light" || savedTheme === "dark") {
          setTheme(savedTheme);
        }
      } catch {
        // Ignore storage errors
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  // Persist to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = {
        wallets,
        transactions,
        cards,
        recipients,
        investments,
        budgets,
        vaults,
        scheduled,
      };
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [
    hydrated,
    storageKey,
    wallets,
    transactions,
    cards,
    recipients,
    investments,
    budgets,
    vaults,
    scheduled,
  ]);

  // Apply theme class to html element
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
    } else {
      root.classList.remove("dark");
      root.classList.add("light");
    }
    if (hydrated) {
      window.localStorage.setItem("aurelia_theme", theme);
    }
  }, [theme, hydrated]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Subtle live investment price simulation
  useEffect(() => {
    if (!liveTicker) return;
    const interval = setInterval(() => {
      setInvestments((prev) =>
        prev.map((asset) => {
          const vol =
            asset.assetClass === "Treasury"
              ? 0.0001
              : asset.assetClass === "Crypto"
                ? 0.0032
                : 0.0014;
          const delta = (Math.random() - 0.485) * vol;
          const nextPrice = Math.max(0.01, Number((asset.price * (1 + delta)).toFixed(2)));
          const nextChange = Number((asset.change24h + delta * 100).toFixed(2));
          return {
            ...asset,
            price: nextPrice,
            change24h: nextChange,
            sparkline: [...asset.sparkline.slice(1), nextPrice],
          };
        })
      );
    }, 4500);
    return () => clearInterval(interval);
  }, [liveTicker]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const togglePrivacyMode = useCallback(() => {
    setPrivacyMode((prev) => !prev);
  }, []);

  const toggleLiveTicker = useCallback(() => {
    setLiveTicker((prev) => !prev);
  }, []);

  const totalCashUsd = useMemo(
    () =>
      wallets.reduce(
        (sum, w) => sum + convertAmount(w.balance, w.currency, "USD"),
        0
      ),
    [wallets]
  );

  const totalInvestmentsUsd = useMemo(
    () => investments.reduce((sum, a) => sum + a.shares * a.price, 0),
    [investments]
  );

  const totalVaultsUsd = useMemo(
    () => vaults.reduce((sum, v) => sum + v.current, 0),
    [vaults]
  );

  const totalNetWorthUsd = totalCashUsd + totalInvestmentsUsd + totalVaultsUsd;

  const monthlyIncomeUsd = useMemo(
    () =>
      transactions
        .filter((t) => t.amount > 0 && t.type === "credit")
        .reduce((sum, t) => sum + Math.abs(t.usdEquivalent), 0),
    [transactions]
  );

  const monthlyExpenseUsd = useMemo(
    () =>
      transactions
        .filter((t) => t.amount < 0 && t.type === "debit")
        .reduce((sum, t) => sum + Math.abs(t.usdEquivalent), 0),
    [transactions]
  );

  const sendMoney: FinanceContextValue["sendMoney"] = useCallback(
    ({ recipientId, amount, currency, note, category = "Transfer" }) => {
      if (amount <= 0) return false;
      const recipient = recipients.find((r) => r.id === recipientId);
      const wallet = wallets.find((w) => w.currency === currency);
      if (!recipient || !wallet) {
        pushToast({
          title: "Transfer unavailable",
          description: "Select a valid source account and recipient.",
          variant: "error",
        });
        return false;
      }
      if (wallet.balance < amount) {
        pushToast({
          title: "Insufficient funds",
          description: `Your ${currency} account only has ${formatCurrency(wallet.balance, currency)}.`,
          variant: "error",
        });
        return false;
      }

      const usdEq = -convertAmount(amount, currency, "USD");
      setWallets((prev) =>
        prev.map((w) =>
          w.currency === currency
            ? { ...w, balance: Number((w.balance - amount).toFixed(2)) }
            : w
        )
      );

      const newTx: Transaction = {
        id: `tx-${Date.now()}`,
        merchant: recipient.name,
        subtitle: `${recipient.bank} • Instant Wire`,
        category,
        type: "debit",
        amount: -amount,
        currency,
        usdEquivalent: usdEq,
        date: new Date().toISOString(),
        status: "completed",
        location: recipient.bank,
        note: note || "Instant transfer via Aurelia Network",
      };
      setTransactions((prev) => [newTx, ...prev]);

      setRecipients((prev) =>
        prev.map((r) => (r.id === recipientId ? { ...r, lastSent: "Just now" } : r))
      );

      setBudgets((prev) =>
        prev.map((b) =>
          b.category === category
            ? { ...b, spent: Number((b.spent + Math.abs(usdEq)).toFixed(2)) }
            : b
        )
      );

      pushToast({
        title: `Sent ${formatCurrency(amount, currency)} to ${recipient.name}`,
        description: "Settled instantaneously with $0 network fee.",
        variant: "success",
      });
      return true;
    },
    [recipients, wallets, pushToast]
  );

  const addFunds: FinanceContextValue["addFunds"] = useCallback(
    ({ amount, currency, source }) => {
      if (amount <= 0) return;
      const usdEq = convertAmount(amount, currency, "USD");
      setWallets((prev) => {
        const exists = prev.some((w) => w.currency === currency);
        if (exists) {
          return prev.map((w) =>
            w.currency === currency
              ? { ...w, balance: Number((w.balance + amount).toFixed(2)) }
              : w
          );
        }
        return [
          ...prev,
          {
            id: `w-${currency.toLowerCase()}`,
            currency,
            name: `${currency} Multi-Currency`,
            symbol: CURRENCY_META[currency].symbol,
            flag: CURRENCY_META[currency].flag,
            balance: amount,
            ibanOrAccount: `AUR-${Math.floor(10000000 + Math.random() * 89999999)}`,
            routingCode: "AURBUS33",
            apy: 2.5,
            monthlyDelta: 100,
          },
        ];
      });

      const newTx: Transaction = {
        id: `tx-${Date.now()}`,
        merchant: `Deposit from ${source}`,
        subtitle: `Instant ${currency} Funding`,
        category: "Income",
        type: "credit",
        amount,
        currency,
        usdEquivalent: usdEq,
        date: new Date().toISOString(),
        status: "completed",
        location: "Aurelia Treasury",
      };
      setTransactions((prev) => [newTx, ...prev]);

      pushToast({
        title: `Added ${formatCurrency(amount, currency)}`,
        description: `Funds from ${source} are available immediately.`,
        variant: "success",
      });
    },
    [pushToast]
  );

  const convertCurrency: FinanceContextValue["convertCurrency"] = useCallback(
    ({ from, to, amount }) => {
      if (from === to || amount <= 0) return false;
      const sourceWallet = wallets.find((w) => w.currency === from);
      if (!sourceWallet || sourceWallet.balance < amount) {
        pushToast({
          title: "Insufficient balance",
          description: `Add more ${from} before converting.`,
          variant: "error",
        });
        return false;
      }

      const rate = getFxRate(from, to);
      const converted = Number((amount * rate).toFixed(CURRENCY_META[to].decimals));
      const usdEq = -convertAmount(amount, from, "USD");

      setWallets((prev) => {
        const targetExists = prev.some((w) => w.currency === to);
        const updated = prev.map((w) => {
          if (w.currency === from) {
            return { ...w, balance: Number((w.balance - amount).toFixed(2)) };
          }
          if (w.currency === to) {
            return { ...w, balance: Number((w.balance + converted).toFixed(2)) };
          }
          return w;
        });
        if (!targetExists) {
          updated.push({
            id: `w-${to.toLowerCase()}`,
            currency: to,
            name: `${to} Multi-Currency`,
            symbol: CURRENCY_META[to].symbol,
            flag: CURRENCY_META[to].flag,
            balance: converted,
            ibanOrAccount: `AUR-${Math.floor(10000000 + Math.random() * 89999999)}`,
            routingCode: "AURBINTL",
            apy: 2.2,
            monthlyDelta: 0,
          });
        }
        return updated;
      });

      const newTx: Transaction = {
        id: `tx-${Date.now()}`,
        merchant: `${from} → ${to} FX Conversion`,
        subtitle: `Mid-market rate @ ${rate.toFixed(4)}`,
        category: "FX Exchange",
        type: "fx",
        amount: -amount,
        currency: from,
        usdEquivalent: usdEq,
        date: new Date().toISOString(),
        status: "completed",
        fxDetails: {
          fromCurrency: from,
          toCurrency: to,
          fromAmount: amount,
          toAmount: converted,
          rate,
        },
      };
      setTransactions((prev) => [newTx, ...prev]);

      pushToast({
        title: `Converted ${formatCurrency(amount, from)} → ${formatCurrency(converted, to)}`,
        description: `Executed at interbank rate 1 ${from} = ${rate.toFixed(4)} ${to}.`,
        variant: "success",
      });
      return true;
    },
    [wallets, pushToast]
  );

  const toggleCardFreeze = useCallback(
    (cardId: string) => {
      const target = cards.find((c) => c.id === cardId);
      if (!target) return;
      const nextFrozen = !target.frozen;
      setCards((prev) =>
        prev.map((c) => (c.id === cardId ? { ...c, frozen: nextFrozen } : c))
      );
      pushToast({
        title: nextFrozen
          ? `Card ••${target.last4} frozen`
          : `Card ••${target.last4} unfrozen`,
        description: nextFrozen
          ? "All new transactions are blocked immediately."
          : "Card is active for online and contactless payments.",
        variant: nextFrozen ? "warning" : "success",
      });
    },
    [cards, pushToast]
  );

  const updateCardLimit = useCallback((cardId: string, limit: number) => {
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, monthlyLimit: limit } : c))
    );
  }, []);

  const toggleCardSetting = useCallback(
    (cardId: string, setting: keyof VirtualCard["settings"]) => {
      setCards((prev) =>
        prev.map((c) =>
          c.id === cardId
            ? {
                ...c,
                settings: { ...c.settings, [setting]: !c.settings[setting] },
              }
            : c
        )
      );
    },
    []
  );

  const createVirtualCard: FinanceContextValue["createVirtualCard"] = useCallback(
    ({ label, monthlyLimit, finish, type, currency }) => {
      const rand4 = () => String(Math.floor(1000 + Math.random() * 9000));
      const last4 = rand4();
      const num = `4532${rand4()}${rand4()}${last4}`;
      const cvv = String(Math.floor(100 + Math.random() * 900));
      const newCard: VirtualCard = {
        id: `card-${Date.now()}`,
        label: label.trim() || "Virtual Spending Card",
        holderName: user.name.toUpperCase(),
        number: num,
        last4,
        expiry: "12/29",
        cvv,
        network: finish === "emerald" ? "MASTERCARD" : "VISA",
        type,
        finish,
        frozen: false,
        monthlyLimit,
        monthlySpent: 0,
        currency,
        settings: {
          contactless: true,
          onlinePayments: true,
          international: true,
          atmWithdrawals: false,
        },
      };
      setCards((prev) => [newCard, ...prev]);
      pushToast({
        title: `Issued "${newCard.label}" (••${last4})`,
        description: `Ready for immediate Apple Pay & online checkout.`,
        variant: "success",
      });
    },
    [pushToast, user.name]
  );

  const executeTrade: FinanceContextValue["executeTrade"] = useCallback(
    ({ symbol, side, usdAmount }) => {
      if (usdAmount <= 0) return false;
      const asset = investments.find((a) => a.symbol === symbol);
      const usdWallet = wallets.find((w) => w.currency === "USD");
      if (!asset || !usdWallet) return false;

      const sharesDelta = usdAmount / asset.price;

      if (side === "buy") {
        if (usdWallet.balance < usdAmount) {
          pushToast({
            title: "Insufficient USD balance",
            description: `You need ${formatCurrency(usdAmount)} in your USD account to buy ${symbol}.`,
            variant: "error",
          });
          return false;
        }
        setWallets((prev) =>
          prev.map((w) =>
            w.currency === "USD"
              ? { ...w, balance: Number((w.balance - usdAmount).toFixed(2)) }
              : w
          )
        );
        setInvestments((prev) =>
          prev.map((a) => {
            if (a.symbol !== symbol) return a;
            const totalShares = a.shares + sharesDelta;
            const weightedCost =
              (a.shares * a.avgCost + usdAmount) / totalShares;
            return {
              ...a,
              shares: Number(totalShares.toFixed(5)),
              avgCost: Number(weightedCost.toFixed(2)),
            };
          })
        );
      } else {
        const positionValue = asset.shares * asset.price;
        if (positionValue + 0.01 < usdAmount) {
          pushToast({
            title: `Not enough ${symbol} shares`,
            description: `Your position is worth ${formatCurrency(positionValue)}.`,
            variant: "error",
          });
          return false;
        }
        setWallets((prev) =>
          prev.map((w) =>
            w.currency === "USD"
              ? { ...w, balance: Number((w.balance + usdAmount).toFixed(2)) }
              : w
          )
        );
        setInvestments((prev) =>
          prev.map((a) =>
            a.symbol === symbol
              ? { ...a, shares: Math.max(0, Number((a.shares - sharesDelta).toFixed(5))) }
              : a
          )
        );
      }

      const newTx: Transaction = {
        id: `tx-${Date.now()}`,
        merchant: `${asset.name} (${asset.symbol})`,
        subtitle: `Market ${side === "buy" ? "Buy" : "Sell"} • ${sharesDelta.toFixed(4)} units @ ${formatCurrency(asset.price)}`,
        category: "Investment",
        type: side === "buy" ? "investment" : "credit",
        amount: side === "buy" ? -usdAmount : usdAmount,
        currency: "USD",
        usdEquivalent: side === "buy" ? -usdAmount : usdAmount,
        date: new Date().toISOString(),
        status: "completed",
        location: "Aurelia Brokerage",
      };
      setTransactions((prev) => [newTx, ...prev]);

      pushToast({
        title: `${side === "buy" ? "Bought" : "Sold"} ${formatCurrency(usdAmount)} of ${symbol}`,
        description: `${sharesDelta.toFixed(4)} units executed at ${formatCurrency(asset.price)}.`,
        variant: "success",
      });
      return true;
    },
    [investments, wallets, pushToast]
  );

  const updateBudgetLimit = useCallback(
    (budgetId: string, limit: number) => {
      setBudgets((prev) =>
        prev.map((b) => (b.id === budgetId ? { ...b, limit: Math.max(100, limit) } : b))
      );
      pushToast({
        title: "Monthly budget updated",
        description: `New spending cap set to ${formatCurrency(limit)}.`,
        variant: "info",
      });
    },
    [pushToast]
  );

  const transferVault: FinanceContextValue["transferVault"] = useCallback(
    ({ vaultId, amount, direction }) => {
      if (amount <= 0) return false;
      const vault = vaults.find((v) => v.id === vaultId);
      const usdWallet = wallets.find((w) => w.currency === "USD");
      if (!vault || !usdWallet) return false;

      if (direction === "deposit") {
        if (usdWallet.balance < amount) {
          pushToast({
            title: "Insufficient USD balance",
            description: "Add funds to your USD account first.",
            variant: "error",
          });
          return false;
        }
        setWallets((prev) =>
          prev.map((w) =>
            w.currency === "USD"
              ? { ...w, balance: Number((w.balance - amount).toFixed(2)) }
              : w
          )
        );
        setVaults((prev) =>
          prev.map((v) =>
            v.id === vaultId ? { ...v, current: Number((v.current + amount).toFixed(2)) } : v
          )
        );
      } else {
        if (vault.current < amount) {
          pushToast({
            title: "Exceeds vault balance",
            description: `${vault.name} currently holds ${formatCurrency(vault.current)}.`,
            variant: "error",
          });
          return false;
        }
        setWallets((prev) =>
          prev.map((w) =>
            w.currency === "USD"
              ? { ...w, balance: Number((w.balance + amount).toFixed(2)) }
              : w
          )
        );
        setVaults((prev) =>
          prev.map((v) =>
            v.id === vaultId ? { ...v, current: Number((v.current - amount).toFixed(2)) } : v
          )
        );
      }

      const newTx: Transaction = {
        id: `tx-${Date.now()}`,
        merchant: `${vault.name} Vault`,
        subtitle: direction === "deposit" ? "Vault Allocation" : "Vault Withdrawal",
        category: "Transfer",
        type: direction === "deposit" ? "debit" : "credit",
        amount: direction === "deposit" ? -amount : amount,
        currency: "USD",
        usdEquivalent: direction === "deposit" ? -amount : amount,
        date: new Date().toISOString(),
        status: "completed",
        location: "Aurelia High-Yield Vault",
      };
      setTransactions((prev) => [newTx, ...prev]);

      pushToast({
        title:
          direction === "deposit"
            ? `Deposited ${formatCurrency(amount)} into ${vault.name}`
            : `Withdrew ${formatCurrency(amount)} from ${vault.name}`,
        description: `Earning ${vault.apy.toFixed(2)}% APY compounded daily.`,
        variant: "success",
      });
      return true;
    },
    [vaults, wallets, pushToast]
  );

  const createVault: FinanceContextValue["createVault"] = useCallback(
    ({ name, target, initialDeposit, accent }) => {
      const usdWallet = wallets.find((w) => w.currency === "USD");
      if (initialDeposit > 0 && (!usdWallet || usdWallet.balance < initialDeposit)) {
        pushToast({
          title: "Insufficient USD balance",
          description: "Reduce your initial deposit or add funds first.",
          variant: "error",
        });
        return false;
      }

      if (initialDeposit > 0) {
        setWallets((prev) =>
          prev.map((w) =>
            w.currency === "USD"
              ? { ...w, balance: Number((w.balance - initialDeposit).toFixed(2)) }
              : w
          )
        );
      }

      const newVault: SavingsVault = {
        id: `v-${Date.now()}`,
        name: name.trim() || "New Treasury Goal",
        emoji: "SPARK",
        target: Math.max(500, target),
        current: initialDeposit,
        apy: 4.85,
        accent,
        autoSaveMonthly: 500,
      };
      setVaults((prev) => [newVault, ...prev]);

      pushToast({
        title: `Created vault "${newVault.name}"`,
        description: `Target ${formatCurrency(newVault.target)} earning 4.85% APY.`,
        variant: "success",
      });
      return true;
    },
    [wallets, pushToast]
  );

  const toggleScheduledPayment = useCallback(
    (id: string) => {
      const target = scheduled.find((s) => s.id === id);
      if (!target) return;
      const nextActive = !target.active;
      setScheduled((prev) =>
        prev.map((s) => (s.id === id ? { ...s, active: nextActive } : s))
      );
      pushToast({
        title: nextActive
          ? `Resumed recurring payment to ${target.recipientName}`
          : `Paused recurring payment to ${target.recipientName}`,
        variant: "info",
      });
    },
    [scheduled, pushToast]
  );

  const updateTransactionDetails = useCallback(
    (txId: string, updates: { note?: string; category?: TransactionCategory }) => {
      setTransactions((prev) =>
        prev.map((t) => (t.id === txId ? { ...t, ...updates } : t))
      );
      setSelectedTransaction((prev) =>
        prev && prev.id === txId ? { ...prev, ...updates } : prev
      );
      pushToast({
        title: "Transaction updated",
        description: "Saved category & receipt notes.",
        variant: "info",
      });
    },
    [pushToast]
  );

  const addRecipient: FinanceContextValue["addRecipient"] = useCallback(
    (data) => {
      const parts = data.name.trim().split(/\s+/);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : data.name.slice(0, 2).toUpperCase();
      const accents = [
        "from-emerald-500 to-teal-600",
        "from-amber-400 to-orange-500",
        "from-indigo-500 to-blue-600",
        "from-rose-500 to-pink-600",
      ];
      const created: Recipient = {
        ...data,
        id: `rec-${Date.now()}`,
        initials,
        accent: accents[Math.floor(Math.random() * accents.length)],
        lastSent: "New contact",
      };
      setRecipients((prev) => [created, ...prev]);
      pushToast({
        title: `Added ${created.name} to beneficiaries`,
        variant: "success",
      });
      return created;
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    setWallets(INITIAL_WALLETS);
    setTransactions(INITIAL_TRANSACTIONS);
    setCards(personalizeCards(user.name));
    setRecipients(INITIAL_RECIPIENTS);
    setInvestments(INITIAL_INVESTMENTS);
    setBudgets(INITIAL_BUDGETS);
    setVaults(INITIAL_VAULTS);
    setScheduled(INITIAL_SCHEDULED);
    window.localStorage.removeItem(storageKey);
    pushToast({
      title: "Demo state restored",
      description: "All accounts, cards, and portfolios reset to initial values.",
      variant: "info",
    });
  }, [pushToast, storageKey, user.name]);

  const signOut = useCallback(async () => {
    if (signingOut) return;
    setSigningOut(true);
    setCommandOpen(false);
    setActiveModal(null);
    setSelectedTransaction(null);
    setActiveTab("overview");
    try {
      await fetch("/api/auth/signout", { method: "POST" });
    } catch {
      // Proceed to login even if network call fails
    } finally {
      router.push("/login");
      router.refresh();
      setSigningOut(false);
    }
  }, [router, signingOut]);

  return (
    <FinanceContext.Provider
      value={{
        user,
        signingOut,
        signOut,
        activeTab,
        setActiveTab,
        theme,
        toggleTheme,
        privacyMode,
        togglePrivacyMode,
        liveTicker,
        toggleLiveTicker,
        commandOpen,
        setCommandOpen,
        activeModal,
        setActiveModal,
        selectedTransaction,
        setSelectedTransaction,
        toasts,
        dismissToast,
        pushToast,
        wallets,
        transactions,
        cards,
        recipients,
        investments,
        budgets,
        vaults,
        scheduled,
        totalCashUsd,
        totalInvestmentsUsd,
        totalVaultsUsd,
        totalNetWorthUsd,
        monthlyIncomeUsd,
        monthlyExpenseUsd,
        sendMoney,
        addFunds,
        convertCurrency,
        toggleCardFreeze,
        updateCardLimit,
        toggleCardSetting,
        createVirtualCard,
        executeTrade,
        updateBudgetLimit,
        transferVault,
        createVault,
        toggleScheduledPayment,
        updateTransactionDetails,
        addRecipient,
        resetDemoData,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used inside FinanceProvider");
  return ctx;
}
