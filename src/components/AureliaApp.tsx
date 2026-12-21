"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FinanceProvider, useFinance } from "@/context/FinanceContext";
import { AppShell } from "@/components/layout/AppShell";
import { OverviewView } from "@/components/views/OverviewView";
import { TransfersView } from "@/components/views/TransfersView";
import { CardsView } from "@/components/views/CardsView";
import { InvestView } from "@/components/views/InvestView";
import { AnalyticsView } from "@/components/views/AnalyticsView";
import { TransactionsView } from "@/components/views/TransactionsView";
import { SecurityView } from "@/components/views/SecurityView";
import { CommandPalette } from "@/components/modals/CommandPalette";
import { ActionModals } from "@/components/modals/ActionModals";
import { TransactionDrawer } from "@/components/modals/TransactionDrawer";
import { ToastStack } from "@/components/ui/ToastStack";
import type { AuthUser } from "@/types/auth";
import type { NavTab } from "@/types/finance";

function ActiveWorkspace() {
  const { activeTab } = useFinance();

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {activeTab === "overview" && <OverviewView />}
          {activeTab === "transfers" && <TransfersView />}
          {activeTab === "cards" && <CardsView />}
          {activeTab === "invest" && <InvestView />}
          {activeTab === "analytics" && <AnalyticsView />}
          {activeTab === "transactions" && <TransactionsView />}
          {activeTab === "security" && <SecurityView />}
        </motion.div>
      </AnimatePresence>

      <CommandPalette />
      <ActionModals />
      <TransactionDrawer />
      <ToastStack />
    </AppShell>
  );
}

export function AureliaApp({
  user,
  initialTab,
}: {
  user?: AuthUser;
  initialTab?: NavTab;
}) {
  return (
    <FinanceProvider
      key={`${user?.id ?? "default"}:${user?.authMethod ?? "password"}`}
      user={user}
      initialTab={initialTab}
    >
      <ActiveWorkspace />
    </FinanceProvider>
  );
}
