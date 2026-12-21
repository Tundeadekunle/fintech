"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ChartNoAxesCombined,
  ShieldCheck,
  Globe,
  CreditCard,
  Vault,
  Eye,
  EyeOff,
  ArrowRight,
  Lock,
  Sparkles,
  AlertCircle,
  KeyRound,
  Fingerprint,
  ArrowLeft,
} from "lucide-react";
import { authenticatePasskeyInBrowser } from "@/lib/webauthn-client";

type AuthMode = "signin" | "signup";

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

export interface MfaUserPreview {
  name: string;
  email: string;
  initials: string;
}

interface AuthScreenProps {
  initialError?: string | null;
  initialMfaUser?: MfaUserPreview | null;
}

const DEMO_CREDENTIALS = [
  {
    name: "Elena Vance",
    tier: "Private Client",
    email: "elena.vance@aurelia.finance",
    password: "Aurelia2026!",
    initials: "EV",
  },
  {
    name: "Marcus Sterling",
    tier: "Institutional Pro",
    email: "marcus.sterling@aurelia.finance",
    password: "Aurelia2026!",
    initials: "MS",
  },
];

export function AuthScreen({
  initialError = null,
  initialMfaUser = null,
}: AuthScreenProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // 2FA challenge step
  const [mfaUser, setMfaUser] = useState<MfaUserPreview | null>(initialMfaUser);
  const [mfaCode, setMfaCode] = useState("");

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setFieldErrors({});
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setMode("signin");
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    setFieldErrors({});
  };

  const completeSignInNavigation = () => {
    setPassword("");
    setName("");
    setMfaCode("");
    setMfaUser(null);
    setMode("signin");
    setLoading(false);
    setPasskeyLoading(false);
    router.push("/");
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);

    try {
      const endpoint = mode === "signin" ? "/api/auth/signin" : "/api/auth/signup";
      const payload =
        mode === "signin" ? { email, password } : { name, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: FieldErrors;
        mfaRequired?: boolean;
        userPreview?: MfaUserPreview;
      };

      if (!res.ok) {
        setError(data.error || "Authentication failed. Please try again.");
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        setLoading(false);
        return;
      }

      if (data.mfaRequired && data.userPreview) {
        setMfaUser(data.userPreview);
        setMfaCode("");
        setLoading(false);
        return;
      }

      completeSignInNavigation();
    } catch {
      setError("Network error while reaching Aurelia Auth. Please try again.");
      setLoading(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: mfaCode }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!res.ok) {
        setError(data.error || "Invalid authenticator code.");
        setLoading(false);
        return;
      }

      completeSignInNavigation();
    } catch {
      setError("Network error while verifying 2FA code.");
      setLoading(false);
    }
  };

  const handlePasskeySignIn = async () => {
    setError(null);
    setPasskeyLoading(true);
    const result = await authenticatePasskeyInBrowser(email || undefined);
    if (!result.ok) {
      setError(result.error);
      setPasskeyLoading(false);
      return;
    }
    completeSignInNavigation();
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Left Brand Showcase */}
      <div className="relative hidden lg:flex lg:w-[48%] xl:w-[52%] flex-col justify-between p-12 border-r border-slate-900/10 dark:border-white/[0.07] bg-surface overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-emerald-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -right-24 w-[420px] h-[420px] rounded-full bg-amber-400/10 blur-3xl"
        />

        {/* Brand header */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <ChartNoAxesCombined className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight block leading-none">
              Aurelia
            </span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-ink-muted font-medium">
              Private Treasury OS
            </span>
          </div>
          <span className="ml-2 text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-semibold">
            PRO
          </span>
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 max-w-lg space-y-6 my-auto py-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Institutional-grade private banking
          </div>

          <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.1] text-ink">
            Command your global liquidity in one operating system.
          </h1>

          <p className="text-sm text-ink-secondary leading-relaxed">
            Multi-currency treasury accounts, metallic virtual cards, zero-markup interbank FX,
            automated high-yield vaults, and brokerage execution—secured by OAuth 2.0 PKCE,
            hardware Passkeys, and TOTP 2FA.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {[
              {
                icon: ShieldCheck,
                title: "$5M FDIC Sweep",
                desc: "Automated partner bank custody",
              },
              {
                icon: Globe,
                title: "0.00% FX Spread",
                desc: "Mid-market USD, EUR, GBP & JPY",
              },
              {
                icon: CreditCard,
                title: "Instant Cards",
                desc: "Dynamic caps & real-time freeze",
              },
              {
                icon: Vault,
                title: "4.90% APY Vaults",
                desc: "Daily compounding reserves",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-elevated/70 border border-slate-900/10 dark:border-white/[0.07] p-4 space-y-1.5"
                >
                  <Icon className="w-4 h-4 text-emerald-500" />
                  <p className="text-xs font-bold text-ink">{item.title}</p>
                  <p className="text-[11px] text-ink-muted leading-snug">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer note */}
        <div className="relative z-10 flex items-center justify-between text-xs text-ink-muted border-t border-slate-900/10 dark:border-white/[0.06] pt-5">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-500" />
            Passkeys · TOTP 2FA · OAuth PKCE
          </span>
          <span className="font-mono">SOC2 Type II · ISO 27001</span>
        </div>
      </div>

      {/* Right Auth Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-md space-y-6"
        >
          {/* Mobile Brand Header */}
          <div className="lg:hidden flex items-center gap-3 justify-center">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <ChartNoAxesCombined className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight block leading-none">
                Aurelia
              </span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-ink-muted font-medium">
                Private Treasury
              </span>
            </div>
          </div>

          <div className="surface-card rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/25 space-y-5">
            {mfaUser ? (
              /* TWO-FACTOR AUTHENTICATION STEP */
              <div className="space-y-5">
                <button
                  type="button"
                  onClick={() => {
                    setMfaUser(null);
                    setMfaCode("");
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to sign in
                </button>

                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight text-ink">
                      Two-Factor Verification
                    </h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Signing in as <span className="text-ink font-medium">{mfaUser.email}</span>
                    </p>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-rose-400"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleVerifyMfa} noValidate className="space-y-4">
                  <div>
                    <label
                      htmlFor="mfa-code"
                      className="text-xs font-medium text-ink-secondary block mb-1.5"
                    >
                      Authenticator or Recovery Code
                    </label>
                    <input
                      id="mfa-code"
                      name="code"
                      type="text"
                      inputMode="text"
                      autoComplete="one-time-code"
                      autoFocus
                      required
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value)}
                      placeholder="123456 or ABCD-1234"
                      className="w-full px-4 py-3 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 font-mono text-lg tracking-widest text-center text-ink placeholder:text-ink-muted focus:outline-none focus:border-emerald-500"
                    />
                    <p className="text-[11px] text-ink-muted mt-1.5">
                      Enter the 6-digit TOTP code from your authenticator app, or one of your
                      single-use recovery backup codes.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !mfaCode.trim()}
                    className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
                  >
                    <span>{loading ? "Verifying..." : "Verify & Continue"}</span>
                    {!loading && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>
              </div>
            ) : (
              /* STANDARD SIGN IN / SIGN UP + OAUTH + PASSKEYS */
              <>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-ink">
                    {mode === "signin" ? "Sign in to Aurelia" : "Open Private Account"}
                  </h2>
                  <p className="text-xs text-ink-muted mt-1">
                    {mode === "signin"
                      ? "Access your multi-currency wallets, cards, and brokerage portfolio."
                      : "Provision your private treasury workspace in seconds."}
                  </p>
                </div>

                {/* Mode Switcher */}
                <div
                  role="tablist"
                  aria-label="Authentication mode"
                  className="grid grid-cols-2 p-1 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/[0.08]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "signin"}
                    onClick={() => switchMode("signin")}
                    className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                      mode === "signin"
                        ? "bg-surface text-ink shadow-sm border border-slate-900/10 dark:border-white/10"
                        : "text-ink-secondary hover:text-ink"
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "signup"}
                    onClick={() => switchMode("signup")}
                    className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                      mode === "signup"
                        ? "bg-surface text-ink shadow-sm border border-slate-900/10 dark:border-white/10"
                        : "text-ink-secondary hover:text-ink"
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-rose-400"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  {mode === "signup" && (
                    <div>
                      <label
                        htmlFor="auth-name"
                        className="text-xs font-medium text-ink-secondary block mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="auth-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Sophia Laurent"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-emerald-500"
                      />
                      {fieldErrors.name && (
                        <p className="text-[11px] text-rose-400 mt-1">
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="text-xs font-medium text-ink-secondary block mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="auth-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="elena.vance@aurelia.finance"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-emerald-500"
                    />
                    {fieldErrors.email && (
                      <p className="text-[11px] text-rose-400 mt-1">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="text-xs font-medium text-ink-secondary block mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete={
                          mode === "signin" ? "current-password" : "new-password"
                        }
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          mode === "signin"
                            ? "Enter your password"
                            : "Minimum 8 characters"
                        }
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-ink-muted hover:text-ink transition-colors"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <p className="text-[11px] text-rose-400 mt-1">
                        {fieldErrors.password}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading || passkeyLoading}
                    className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
                  >
                    <span>
                      {loading
                        ? mode === "signin"
                          ? "Signing in..."
                          : "Creating account..."
                        : mode === "signin"
                          ? "Sign In"
                          : "Create Account"}
                    </span>
                    {!loading && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>

                {/* OAuth + Passkey Divider & Buttons */}
                <div className="space-y-2.5 pt-1">
                  <div className="relative flex items-center">
                    <div className="flex-1 border-t border-slate-900/10 dark:border-white/[0.08]" />
                    <span className="px-3 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                      Or continue with
                    </span>
                    <div className="flex-1 border-t border-slate-900/10 dark:border-white/[0.08]" />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        window.location.assign(
                          `${window.location.origin}/api/auth/oauth/google`
                        )
                      }
                      className="py-2.5 px-3 rounded-xl bg-elevated hover:bg-slate-900/10 dark:hover:bg-white/10 border border-slate-900/10 dark:border-white/[0.08] text-xs font-semibold text-ink flex items-center justify-center gap-2 transition-colors"
                    >
                      <span className="w-4 h-4 rounded-full bg-white text-slate-900 font-bold text-[10px] flex items-center justify-center">
                        G
                      </span>
                      Google
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        window.location.assign(
                          `${window.location.origin}/api/auth/oauth/github`
                        )
                      }
                      className="py-2.5 px-3 rounded-xl bg-elevated hover:bg-slate-900/10 dark:hover:bg-white/10 border border-slate-900/10 dark:border-white/[0.08] text-xs font-semibold text-ink flex items-center justify-center gap-2 transition-colors"
                    >
                      <span className="w-4 h-4 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-mono font-bold text-[9px] flex items-center justify-center">
                        GH
                      </span>
                      GitHub
                    </button>
                  </div>

                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={handlePasskeySignIn}
                      disabled={loading || passkeyLoading}
                      className="w-full py-2.5 px-3 rounded-xl bg-elevated hover:bg-emerald-500/10 hover:border-emerald-500/40 border border-slate-900/10 dark:border-white/[0.08] text-xs font-semibold text-ink flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                    >
                      <Fingerprint className="w-4 h-4 text-emerald-500" />
                      <span>
                        {passkeyLoading
                          ? "Waiting for Passkey..."
                          : "Sign in with Passkey"}
                      </span>
                    </button>
                  )}
                </div>

                {/* Quick Demo Credentials */}
                {mode === "signin" && (
                  <div className="pt-4 border-t border-slate-900/10 dark:border-white/[0.07] space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Demo Private Client Access
                    </p>
                    <div className="space-y-2">
                      {DEMO_CREDENTIALS.map((demo) => (
                        <button
                          key={demo.email}
                          type="button"
                          onClick={() => fillDemo(demo.email, demo.password)}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-elevated/70 hover:bg-elevated border border-slate-900/10 dark:border-white/[0.07] hover:border-emerald-500/40 transition-colors text-left"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-amber-400 flex items-center justify-center text-[11px] font-bold text-slate-950 shrink-0">
                              {demo.initials}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-ink truncate">
                                {demo.name}
                              </p>
                              <p className="text-[11px] font-mono text-ink-muted truncate">
                                {demo.email}
                              </p>
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold text-emerald-500 shrink-0">
                            Use credentials
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
