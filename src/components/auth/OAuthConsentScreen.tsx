"use client";

import React, { useState } from "react";
import { ShieldCheck, Lock, ArrowRight, X, CheckCircle2 } from "lucide-react";
import type { OAuthProvider } from "@/types/auth";
import { SANDBOX_OAUTH_IDENTITIES } from "@/lib/oauth-identities";

interface OAuthConsentScreenProps {
  provider: OAuthProvider;
  state: string;
  codeChallenge: string;
  redirectUri: string;
}

export function OAuthConsentScreen({
  provider,
  state,
  codeChallenge,
  redirectUri,
}: OAuthConsentScreenProps) {
  const identities = SANDBOX_OAUTH_IDENTITIES[provider];
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const providerLabel = provider === "google" ? "Google" : "GitHub";
  const selected = identities[selectedIdx];

  const handleApprove = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/oauth/sandbox/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          state,
          codeChallenge,
          email: selected.email,
          name: selected.name,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        redirectUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.redirectUrl) {
        setError(data.error || "Unable to authorize OAuth request.");
        setSubmitting(false);
        return;
      }
      window.location.assign(data.redirectUrl);
    } catch {
      setError("Network error while authorizing.");
      setSubmitting(false);
    }
  };

  const handleDeny = () => {
    const denyUrl = new URL(redirectUri);
    denyUrl.searchParams.set("error", "access_denied");
    denyUrl.searchParams.set("state", state);
    window.location.assign(denyUrl.toString());
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
      <div className="w-full max-w-md surface-card rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/30 space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-semibold">
            OAuth 2.0 + PKCE Sandbox
          </span>
          <span className="text-xs font-mono text-ink-muted">S256 Verified</span>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-bold tracking-tight text-ink">
            Continue with {providerLabel}
          </h1>
          <p className="text-xs text-ink-muted leading-relaxed">
            <strong>Aurelia Private Treasury</strong> is requesting permission to
            verify your {providerLabel} identity (email &amp; profile).
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-400"
          >
            {error}
          </div>
        )}

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Choose {providerLabel} Account
          </p>
          {identities.map((identity, idx) => {
            const active = idx === selectedIdx;
            return (
              <button
                key={identity.email}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl border transition-all text-left ${
                  active
                    ? "bg-emerald-500/10 border-emerald-500/50"
                    : "bg-elevated/70 border-slate-900/10 dark:border-white/[0.07] hover:bg-elevated"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-xs font-bold text-white shrink-0">
                    {identity.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink truncate">
                      {identity.name}
                    </p>
                    <p className="text-[11px] font-mono text-ink-secondary truncate">
                      {identity.email}
                    </p>
                    <p className="text-[10px] text-ink-muted truncate">
                      {identity.subtitle}
                    </p>
                  </div>
                </div>
                {active && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        <div className="rounded-xl bg-elevated/60 px-3.5 py-2.5 text-[11px] text-ink-muted flex items-center gap-2 border border-slate-900/5 dark:border-white/[0.06]">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Protected by CSRF state cookie and PKCE S256 challenge.</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDeny}
            disabled={submitting}
            className="py-2.5 rounded-xl bg-elevated hover:bg-slate-900/10 dark:hover:bg-white/10 text-ink text-xs font-semibold flex items-center justify-center gap-1.5 border border-slate-900/10 dark:border-white/10 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Deny Access
          </button>
          <button
            type="button"
            onClick={handleApprove}
            disabled={submitting}
            className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 transition-all"
          >
            <span>{submitting ? "Authorizing..." : "Authorize & Continue"}</span>
            {!submitting && <ArrowRight className="w-3.5 h-3.5" />}
          </button>
        </div>

        <p className="text-[10px] text-center text-ink-muted flex items-center justify-center gap-1">
          <Lock className="w-3 h-3" />
          Configure GOOGLE_CLIENT_ID / GITHUB_CLIENT_ID to use live providers
        </p>
      </div>
    </div>
  );
}
