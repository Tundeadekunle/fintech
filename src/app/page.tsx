import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { AureliaApp } from "@/components/AureliaApp";
import type { NavTab } from "@/types/finance";

const VALID_TABS = new Set<NavTab>([
  "overview",
  "transfers",
  "cards",
  "invest",
  "analytics",
  "transactions",
  "security",
]);

async function AuthenticatedHome({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  const tabParam = typeof params.tab === "string" ? params.tab : "";
  const initialTab = VALID_TABS.has(tabParam as NavTab)
    ? (tabParam as NavTab)
    : "overview";

  return <AureliaApp user={user} initialTab={initialTab} />;
}

function WorkspaceSkeleton() {
  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 animate-pulse" />
        <p className="text-xs font-mono text-ink-muted">
          Verifying private treasury session...
        </p>
      </div>
    </div>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <AuthenticatedHome searchParams={searchParams} />
    </Suspense>
  );
}
