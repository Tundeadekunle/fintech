"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  KeyRound,
  Fingerprint,
  Globe,
  Copy,
  Check,
  Trash2,
  Plus,
  AlertCircle,
  Lock,
  CheckCircle2,
  Unlink,
  Link2,
} from "lucide-react";
import { useFinance } from "@/context/FinanceContext";
import type { OAuthProvider, SecurityOverview } from "@/types/auth";
import { registerPasskeyInBrowser } from "@/lib/webauthn-client";

const AUTH_METHOD_LABELS: Record<string, string> = {
  password: "Email & Password",
  "password+2fa": "Password + TOTP 2FA",
  passkey: "WebAuthn Passkey",
  "oauth:google": "Google OAuth 2.0",
  "oauth:github": "GitHub OAuth 2.0",
};

export function SecurityView() {
  const { user, pushToast } = useFinance();

  const [overview, setOverview] = useState<SecurityOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // TOTP 2FA setup & disable state
  const [totpSetup, setTotpSetup] = useState<{
    secret: string;
    otpauthUri: string;
  } | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [disabling2fa, setDisabling2fa] = useState(false);
  const [disableInput, setDisableInput] = useState("");
  const [totpBusy, setTotpBusy] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedBackups, setCopiedBackups] = useState(false);

  // Passkey state
  const [passkeyName, setPasskeyName] = useState("Device Passkey");
  const [passkeyBusy, setPasskeyBusy] = useState(false);

  const loadSecurity = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/security");
      if (!res.ok) {
        setError("Unable to load security settings.");
        setLoading(false);
        return;
      }
      const data = (await res.json()) as SecurityOverview;
      setOverview(data);
      setError(null);
    } catch {
      setError("Network error while loading security settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/security")
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          setError("Unable to load security settings.");
          return;
        }
        const data = (await res.json()) as SecurityOverview;
        if (!cancelled) {
          setOverview(data);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) setError("Network error while loading security settings.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleStart2fa = async () => {
    setError(null);
    setTotpBusy(true);
    try {
      const res = await fetch("/api/auth/2fa/setup", { method: "POST" });
      const data = (await res.json()) as {
        secret?: string;
        otpauthUri?: string;
        error?: string;
      };
      if (!res.ok || !data.secret || !data.otpauthUri) {
        setError(data.error || "Failed to initialize 2FA setup.");
        return;
      }
      setTotpSetup({ secret: data.secret, otpauthUri: data.otpauthUri });
      setTotpCode("");
      setBackupCodes(null);
    } finally {
      setTotpBusy(false);
    }
  };

  const handleEnable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setTotpBusy(true);
    try {
      const res = await fetch("/api/auth/2fa/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: totpCode }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        backupCodes?: string[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Invalid authenticator code.");
        return;
      }
      setTotpSetup(null);
      setTotpCode("");
      setBackupCodes(data.backupCodes || []);
      await loadSecurity();
      pushToast({
        title: "Two-factor authentication enabled",
        description: "Save your single-use recovery backup codes securely.",
        variant: "success",
      });
    } finally {
      setTotpBusy(false);
    }
  };

  const handleDisable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setTotpBusy(true);
    try {
      const res = await fetch("/api/auth/2fa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codeOrPassword: disableInput }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to disable 2FA.");
        return;
      }
      setDisabling2fa(false);
      setDisableInput("");
      setBackupCodes(null);
      await loadSecurity();
      pushToast({
        title: "Two-factor authentication disabled",
        variant: "warning",
      });
    } finally {
      setTotpBusy(false);
    }
  };

  const handleRegisterPasskey = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPasskeyBusy(true);
    try {
      const result = await registerPasskeyInBrowser(
        passkeyName.trim() || "Device Passkey"
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPasskeyName("Device Passkey");
      await loadSecurity();
      pushToast({
        title: "Passkey registered",
        description: "You can now sign in passwordlessly with biometrics.",
        variant: "success",
      });
    } finally {
      setPasskeyBusy(false);
    }
  };

  const handleDeletePasskey = async (id: string, name: string) => {
    setError(null);
    const res = await fetch(`/api/auth/passkey/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error || "Unable to revoke passkey.");
      return;
    }
    await loadSecurity();
    pushToast({
      title: `Revoked passkey "${name}"`,
      variant: "info",
    });
  };

  const handleUnlinkOAuth = async (provider: OAuthProvider) => {
    setError(null);
    const res = await fetch(`/api/auth/oauth/${provider}/unlink`, {
      method: "POST",
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setError(data.error || `Unable to disconnect ${provider}.`);
      return;
    }
    await loadSecurity();
    pushToast({
      title: `Disconnected ${provider === "google" ? "Google" : "GitHub"}`,
      variant: "info",
    });
  };

  const copyText = (text: string, which: "secret" | "backups") => {
    navigator.clipboard?.writeText(text);
    if (which === "secret") {
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 1800);
    } else {
      setCopiedBackups(true);
      setTimeout(() => setCopiedBackups(false), 1800);
    }
  };

  const activeMethodLabel =
    AUTH_METHOD_LABELS[overview?.user.authMethod || user.authMethod || "password"] ||
    "Email & Password";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-500">
            Identity &amp; Custody Controls
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
            Security &amp; Authentication
          </h1>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-500 self-start sm:self-auto">
          <Lock className="w-3.5 h-3.5" />
          Session Method: {activeMethodLabel}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-400"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Active Identity Strip */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-amber-400 flex items-center justify-center text-sm font-extrabold text-slate-950 shadow-md">
            {user.initials}
          </div>
          <div>
            <h2 className="text-base font-bold text-ink">{user.name}</h2>
            <p className="text-xs font-mono text-ink-secondary">{user.email}</p>
            <p className="text-[11px] text-ink-muted mt-0.5">
              {user.tier} · Account ••{user.accountSuffix}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`text-xs font-semibold px-3 py-1 rounded-full border ${
              overview?.totpEnabled
                ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/25"
                : "bg-amber-500/10 text-amber-500 border-amber-500/25"
            }`}
          >
            {overview?.totpEnabled ? "2FA Enabled" : "2FA Not Enabled"}
          </span>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-elevated text-ink-secondary border border-slate-900/10 dark:border-white/[0.08]">
            {overview?.passkeys.length ?? 0} Passkey
            {(overview?.passkeys.length ?? 0) === 1 ? "" : "s"}
          </span>
        </div>
      </section>

      {loading ? (
        <div className="surface-card rounded-3xl p-10 text-center text-xs font-mono text-ink-muted">
          Loading cryptographic security controls...
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* TOTP 2FA Panel */}
          <section className="xl:col-span-6 surface-card rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-ink">
                    Two-Factor Authentication (TOTP)
                  </h2>
                  <p className="text-xs text-ink-muted">
                    RFC 6238 authenticator app protection &amp; single-use backup codes
                  </p>
                </div>
              </div>
              {overview?.totpEnabled && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active
                </span>
              )}
            </div>

            {!overview?.totpEnabled && !totpSetup && (
              <div className="rounded-2xl bg-elevated/70 p-4 border border-slate-900/5 dark:border-white/[0.07] space-y-3">
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Protect password and OAuth sign-ins with a time-based 6-digit code from
                  Google Authenticator, 1Password, or Authy.
                </p>
                <button
                  type="button"
                  onClick={handleStart2fa}
                  disabled={totpBusy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all shadow-md shadow-emerald-500/20"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {totpBusy ? "Generating secret..." : "Set Up Authenticator 2FA"}
                </button>
              </div>
            )}

            {totpSetup && (
              <form
                onSubmit={handleEnable2fa}
                className="rounded-2xl bg-elevated p-4 border border-emerald-500/30 space-y-4"
              >
                <div className="space-y-2">
                  <p className="text-xs font-bold text-ink">
                    Step 1 — Add secret key to your authenticator app
                  </p>
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-surface border border-slate-900/10 dark:border-white/10">
                    <code
                      data-testid="totp-secret"
                      className="font-mono text-xs font-bold text-emerald-500 tracking-wider break-all"
                    >
                      {totpSetup.secret}
                    </code>
                    <button
                      type="button"
                      onClick={() => copyText(totpSetup.secret, "secret")}
                      className="p-1.5 rounded-lg bg-elevated hover:bg-emerald-500/15 text-ink-secondary hover:text-emerald-500 transition-colors shrink-0"
                      aria-label="Copy TOTP secret"
                    >
                      {copiedSecret ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="text-[10px] font-mono text-ink-muted break-all">
                    URI: {totpSetup.otpauthUri}
                  </p>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="totp-verify-code"
                    className="text-xs font-bold text-ink block"
                  >
                    Step 2 — Enter 6-digit code to activate
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="totp-verify-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      placeholder="000000"
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-surface border border-slate-900/10 dark:border-white/10 font-mono text-base font-bold tracking-widest text-ink focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={totpBusy}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors"
                    >
                      {totpBusy ? "Activating..." : "Activate 2FA"}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {backupCodes && backupCodes.length > 0 && (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-amber-400">
                    Save Your Single-Use Recovery Codes
                  </p>
                  <button
                    type="button"
                    onClick={() => copyText(backupCodes.join("\n"), "backups")}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:underline"
                  >
                    {copiedBackups ? (
                      <>
                        <Check className="w-3 h-3" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copy All
                      </>
                    )}
                  </button>
                </div>
                <div
                  data-testid="backup-codes"
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                >
                  {backupCodes.map((code) => (
                    <code
                      key={code}
                      className="px-2 py-1.5 rounded-lg bg-surface text-center font-mono text-xs font-semibold text-ink border border-slate-900/10 dark:border-white/10"
                    >
                      {code}
                    </code>
                  ))}
                </div>
              </div>
            )}

            {overview?.totpEnabled && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between rounded-2xl bg-elevated/70 px-4 py-3 text-xs border border-slate-900/5 dark:border-white/[0.07]">
                  <span className="text-ink-secondary">
                    Recovery backup codes remaining
                  </span>
                  <span className="font-mono font-bold text-ink">
                    {overview.backupCodesRemaining} / 8
                  </span>
                </div>

                {!disabling2fa ? (
                  <button
                    type="button"
                    onClick={() => setDisabling2fa(true)}
                    className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 text-xs font-semibold transition-colors"
                  >
                    Disable Two-Factor Authentication
                  </button>
                ) : (
                  <form
                    onSubmit={handleDisable2fa}
                    className="rounded-2xl bg-elevated p-4 border border-rose-500/30 space-y-3"
                  >
                    <label
                      htmlFor="disable-2fa-input"
                      className="text-xs font-semibold text-ink block"
                    >
                      Confirm with a 6-digit TOTP code or your password
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="disable-2fa-input"
                        type="password"
                        required
                        value={disableInput}
                        onChange={(e) => setDisableInput(e.target.value)}
                        placeholder="6-digit code or password"
                        className="flex-1 px-3 py-2 rounded-xl bg-surface border border-slate-900/10 dark:border-white/10 text-xs text-ink"
                      />
                      <button
                        type="submit"
                        disabled={totpBusy}
                        className="px-3.5 py-2 rounded-xl bg-rose-500 text-white font-bold text-xs"
                      >
                        Confirm Disable
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDisabling2fa(false);
                          setDisableInput("");
                        }}
                        className="px-3 py-2 rounded-xl bg-surface text-xs text-ink-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </section>

          {/* Passkeys (WebAuthn) Panel */}
          <section className="xl:col-span-6 surface-card rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                <Fingerprint className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-ink">
                  Passkeys (WebAuthn)
                </h2>
                <p className="text-xs text-ink-muted">
                  Phishing-resistant biometric sign-in via Touch ID, Face ID, or security key
                </p>
              </div>
            </div>

            <form onSubmit={handleRegisterPasskey} className="flex gap-2">
              <input
                type="text"
                value={passkeyName}
                onChange={(e) => setPasskeyName(e.target.value)}
                aria-label="Passkey device name"
                placeholder="e.g. MacBook Pro Touch ID"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-xs text-ink focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={passkeyBusy}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-xs transition-all shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                {passkeyBusy ? "Registering..." : "Register Passkey"}
              </button>
            </form>

            {overview && overview.passkeys.length > 0 ? (
              <div className="space-y-2.5">
                {overview.passkeys.map((pk) => (
                  <div
                    key={pk.id}
                    className="rounded-2xl bg-elevated/70 border border-slate-900/5 dark:border-white/[0.07] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-ink truncate">
                        {pk.name}
                      </p>
                      <p className="text-[11px] font-mono text-ink-muted mt-0.5">
                        Added{" "}
                        {new Date(pk.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                        {pk.lastUsedAt
                          ? ` · Last used ${new Date(pk.lastUsedAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}`
                          : " · Never used"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePasskey(pk.id, pk.name)}
                      aria-label={`Revoke ${pk.name}`}
                      className="p-2 rounded-xl text-ink-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-elevated/50 border border-dashed border-slate-900/15 dark:border-white/10 p-6 text-center text-xs text-ink-muted">
                No passkeys registered yet. Add a device passkey for instant passwordless sign-in.
              </div>
            )}
          </section>

          {/* Connected OAuth Providers Panel */}
          <section className="xl:col-span-12 surface-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-ink">
                  Connected OAuth 2.0 Providers
                </h2>
                <p className="text-xs text-ink-muted">
                  PKCE S256 federated identity providers linked to your Aurelia treasury account
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(
                [
                  {
                    id: "google" as const,
                    label: "Google",
                    desc: "Sign in with Google Workspace or personal Google account",
                    badge: "G",
                  },
                  {
                    id: "github" as const,
                    label: "GitHub",
                    desc: "Sign in with your GitHub organization or developer identity",
                    badge: "GH",
                  },
                ]
              ).map((provider) => {
                const connected =
                  overview?.oauthProviders.includes(provider.id) ?? false;
                return (
                  <div
                    key={provider.id}
                    className="rounded-2xl bg-elevated/70 border border-slate-900/5 dark:border-white/[0.07] p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-surface border border-slate-900/10 dark:border-white/10 flex items-center justify-center font-mono text-xs font-bold text-ink shrink-0">
                        {provider.badge}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-ink">
                            {provider.label}
                          </p>
                          {connected && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
                              Connected
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-ink-muted truncate">
                          {provider.desc}
                        </p>
                      </div>
                    </div>

                    {connected ? (
                      <button
                        type="button"
                        onClick={() => handleUnlinkOAuth(provider.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface hover:bg-rose-500/15 hover:text-rose-400 text-ink-secondary text-xs font-semibold border border-slate-900/10 dark:border-white/10 transition-colors shrink-0"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        Disconnect
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          window.location.assign(
                            `${window.location.origin}/api/auth/oauth/${provider.id}?mode=link`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-500 text-xs font-bold transition-colors shrink-0"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        Connect
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </motion.div>
  );
}
