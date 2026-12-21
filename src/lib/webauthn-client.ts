"use client";

export function base64UrlToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const padded =
    base64Url.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (base64Url.length % 4)) % 4);
  const binary = window.atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function arrayBufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window
    .btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.credentials !== "undefined"
  );
}

interface ServerRegOptions {
  challenge: string;
  rp: { name: string; id: string };
  user: { id: string; name: string; displayName: string };
  pubKeyCredParams: PublicKeyCredentialParameters[];
  timeout: number;
  attestation: AttestationConveyancePreference;
  authenticatorSelection: AuthenticatorSelectionCriteria;
  excludeCredentials?: Array<{
    id: string;
    type: PublicKeyCredentialType;
    transports?: AuthenticatorTransport[];
  }>;
}

interface ServerAuthOptions {
  challenge: string;
  rpId: string;
  timeout: number;
  userVerification: UserVerificationRequirement;
  allowCredentials?: Array<{
    id: string;
    type: PublicKeyCredentialType;
    transports?: AuthenticatorTransport[];
  }>;
}

export async function registerPasskeyInBrowser(
  passkeyName: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isWebAuthnSupported()) {
    return {
      ok: false,
      error: "Passkeys (WebAuthn) are not supported in this browser.",
    };
  }

  try {
    const optRes = await fetch("/api/auth/passkey/register/options", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    if (!optRes.ok) {
      const err = (await optRes.json().catch(() => ({}))) as { error?: string };
      return {
        ok: false,
        error: err.error || "Unable to start passkey registration.",
      };
    }

    const opts = (await optRes.json()) as ServerRegOptions;

    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: base64UrlToUint8Array(opts.challenge),
        rp: opts.rp,
        user: {
          id: base64UrlToUint8Array(opts.user.id),
          name: opts.user.name,
          displayName: opts.user.displayName,
        },
        pubKeyCredParams: opts.pubKeyCredParams,
        timeout: opts.timeout,
        attestation: opts.attestation,
        authenticatorSelection: opts.authenticatorSelection,
        excludeCredentials: (opts.excludeCredentials || []).map((c) => ({
          ...c,
          id: base64UrlToUint8Array(c.id),
        })),
      },
    })) as PublicKeyCredential | null;

    if (!credential) {
      return { ok: false, error: "Passkey creation was cancelled." };
    }

    const attestationResponse =
      credential.response as AuthenticatorAttestationResponse;

    const publicKeyBuffer =
      typeof attestationResponse.getPublicKey === "function"
        ? attestationResponse.getPublicKey()
        : null;
    const authDataBuffer =
      typeof attestationResponse.getAuthenticatorData === "function"
        ? attestationResponse.getAuthenticatorData()
        : null;
    const publicKeyAlgorithm =
      typeof attestationResponse.getPublicKeyAlgorithm === "function"
        ? attestationResponse.getPublicKeyAlgorithm()
        : -7;
    const transports =
      typeof attestationResponse.getTransports === "function"
        ? attestationResponse.getTransports()
        : undefined;

    if (!publicKeyBuffer || !authDataBuffer) {
      return {
        ok: false,
        error: "Browser did not expose WebAuthn public key material.",
      };
    }

    const verifyRes = await fetch("/api/auth/passkey/register/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: arrayBufferToBase64Url(credential.rawId),
        name: passkeyName,
        clientDataJSON: arrayBufferToBase64Url(
          attestationResponse.clientDataJSON
        ),
        authenticatorData: arrayBufferToBase64Url(authDataBuffer),
        publicKey: arrayBufferToBase64Url(publicKeyBuffer),
        publicKeyAlgorithm,
        transports,
      }),
    });

    if (!verifyRes.ok) {
      const err = (await verifyRes.json().catch(() => ({}))) as {
        error?: string;
      };
      return {
        ok: false,
        error: err.error || "Passkey verification failed.",
      };
    }

    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error && err.name === "NotAllowedError"
        ? "Passkey prompt was dismissed or timed out."
        : "Unable to register passkey on this device.";
    return { ok: false, error: message };
  }
}

export async function authenticatePasskeyInBrowser(
  email?: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isWebAuthnSupported()) {
    return {
      ok: false,
      error: "Passkeys (WebAuthn) are not supported in this browser.",
    };
  }

  try {
    const optRes = await fetch("/api/auth/passkey/authenticate/options", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (!optRes.ok) {
      const err = (await optRes.json().catch(() => ({}))) as { error?: string };
      return {
        ok: false,
        error: err.error || "Unable to start passkey sign-in.",
      };
    }

    const opts = (await optRes.json()) as ServerAuthOptions;
    if (!opts.allowCredentials || opts.allowCredentials.length === 0) {
      return {
        ok: false,
        error:
          "No passkeys registered yet. Sign in first and register a passkey in Security & Auth.",
      };
    }

    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge: base64UrlToUint8Array(opts.challenge),
        rpId: opts.rpId,
        timeout: opts.timeout,
        userVerification: opts.userVerification,
        allowCredentials: opts.allowCredentials.map((c) => ({
          ...c,
          id: base64UrlToUint8Array(c.id),
        })),
      },
    })) as PublicKeyCredential | null;

    if (!assertion) {
      return { ok: false, error: "Passkey sign-in was cancelled." };
    }

    const assertionResponse =
      assertion.response as AuthenticatorAssertionResponse;

    const verifyRes = await fetch("/api/auth/passkey/authenticate/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: arrayBufferToBase64Url(assertion.rawId),
        clientDataJSON: arrayBufferToBase64Url(assertionResponse.clientDataJSON),
        authenticatorData: arrayBufferToBase64Url(
          assertionResponse.authenticatorData
        ),
        signature: arrayBufferToBase64Url(assertionResponse.signature),
      }),
    });

    if (!verifyRes.ok) {
      const err = (await verifyRes.json().catch(() => ({}))) as {
        error?: string;
      };
      return {
        ok: false,
        error: err.error || "Passkey verification failed.",
      };
    }

    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error && err.name === "NotAllowedError"
        ? "Passkey prompt was dismissed or no matching passkey was found."
        : "Unable to authenticate with passkey.";
    return { ok: false, error: message };
  }
}
