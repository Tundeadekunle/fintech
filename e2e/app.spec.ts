import { expect, test, type Page } from "@playwright/test";
import { generateTotpCode } from "../src/lib/totp";

async function signInAsElena(page: Page) {
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: /sign in to aurelia/i })
  ).toBeVisible();
  await page.getByRole("button", { name: /elena vance/i }).click();
  await expect(page.getByLabel(/email address/i)).toHaveValue(
    "elena.vance@aurelia.finance"
  );
  await page.getByRole("button", { name: /^sign in$/i }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { name: /good evening, elena/i })
  ).toBeVisible();
}

test.describe("Aurelia Private Treasury — Full Web App E2E", () => {
  test("authentication: route guard, invalid login, sign in, reload persistence, and sign out", async ({
    page,
  }) => {
    // 1. Unauthenticated access to "/" redirects to "/login"
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: /sign in to aurelia/i })
    ).toBeVisible();

    // 2. Invalid credentials show error alert and keep user on /login
    await page.getByLabel(/email address/i).fill("elena.vance@aurelia.finance");
    await page.getByLabel(/^password$/i).fill("WrongPassword!");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(
      page.locator('[role="alert"]:not(#__next-route-announcer__)')
    ).toContainText(/invalid email or password/i);
    await expect(page).toHaveURL(/\/login$/);

    // 3. Sign in with valid demo credentials
    await page.getByRole("button", { name: /elena vance/i }).click();
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { name: /good evening, elena/i })
    ).toBeVisible();
    await expect(page.locator("aside")).toContainText("Elena Vance");
    await expect(page.locator("aside")).toContainText("Private Client ••8842");

    // 4. Visiting /login while authenticated redirects back to /
    await page.goto("/login");
    await expect(page).toHaveURL(/\/$/);

    // 5. Session persists across reload
    await page.reload();
    await expect(
      page.getByRole("heading", { name: /good evening, elena/i })
    ).toBeVisible();

    // 6. Sign out clears session and protects "/" again
    await page.locator("aside").getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("sign up new account, sign out via command palette, and sign back in", async ({
    page,
  }) => {
    const uniqueEmail = `sophia.${Date.now()}@aurelia.finance`;

    await page.goto("/login");
    await page.getByRole("tab", { name: /create account/i }).click();
    await expect(
      page.getByRole("heading", { name: /open private account/i })
    ).toBeVisible();

    // Validation check on short password
    await page.getByLabel(/full name/i).fill("Sophia Laurent");
    await page.getByLabel(/email address/i).fill(uniqueEmail);
    await page.getByLabel(/^password$/i).fill("short");
    await page.getByRole("button", { name: /^create account$/i }).click();
    await expect(
      page.locator('[role="alert"]:not(#__next-route-announcer__)')
    ).toBeVisible();
    await expect(page.getByText(/at least 8 characters/i)).toBeVisible();

    // Valid registration
    await page.getByLabel(/^password$/i).fill("PrivateWealth2026!");
    await page.getByRole("button", { name: /^create account$/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { name: /good evening, sophia/i })
    ).toBeVisible();
    await expect(page.locator("aside")).toContainText("Sophia Laurent");
    await expect(page.getByText("SOPHIA LAURENT").first()).toBeVisible();

    // Sign out through Command Palette (Ctrl+K)
    await page.keyboard.press("Control+k");
    const palette = page.getByRole("dialog", { name: /command palette/i });
    await expect(palette).toBeVisible();
    await palette.getByPlaceholder(/type a command/i).fill("Sign Out");
    await palette.getByRole("button", { name: /sign out of aurelia/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    // Sign back in with newly registered credentials
    await page.getByLabel(/email address/i).fill(uniqueEmail);
    await page.getByLabel(/^password$/i).fill("PrivateWealth2026!");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { name: /good evening, sophia/i })
    ).toBeVisible();
  });

  test("overview dashboard: net worth ranges, privacy mode, theme, card flip/freeze, notifications & quick modals", async ({
    page,
  }) => {
    await signInAsElena(page);

    // Switch chart timeframes
    for (const range of ["1W", "3M", "1Y", "ALL", "1M"]) {
      await page.getByRole("button", { name: range, exact: true }).click();
    }

    // Privacy mode masks balances, then restores
    const privacyBtn = page.getByRole("button", { name: /toggle privacy mode/i });
    await privacyBtn.click();
    await expect(page.getByText("$••••••").first()).toBeVisible();
    await privacyBtn.click();

    // Theme toggle switches html class between dark and light
    const themeBtn = page.getByRole("button", { name: /toggle color theme/i });
    await themeBtn.click();
    await expect(page.locator("html")).toHaveClass(/\blight\b/);
    await themeBtn.click();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);

    // Notifications popover -> open transaction receipt -> close
    await page.getByRole("button", { name: /activity notifications/i }).click();
    await expect(page.getByText("Recent Activity").first()).toBeVisible();
    await page
      .getByRole("button", { name: /stripe payout — advisory retainer/i })
      .first()
      .click();
    const drawer = page.getByRole("dialog", {
      name: /transaction receipt details/i,
    });
    await expect(drawer).toBeVisible();
    await drawer.getByRole("button", { name: /close receipt/i }).click();
    await expect(drawer).toBeHidden();

    // Flip primary card and flip back
    await page.getByTitle(/flip card to reveal details/i).click();
    await expect(page.getByText("4532 8910 4421 8842")).toBeVisible();
    await page.getByRole("button", { name: /flip front/i }).click();

    // Freeze and unfreeze primary card
    await page.getByRole("button", { name: /freeze card/i }).click();
    await expect(page.getByRole("button", { name: /unfreeze/i })).toBeVisible();
    await page.getByRole("button", { name: /unfreeze/i }).click();

    // Send Money modal
    await page.locator("main").getByRole("button", { name: /send money/i }).click();
    const sendDialog = page.getByRole("dialog");
    await expect(sendDialog).toBeVisible();
    await sendDialog.locator('input[type="number"]').fill("250");
    await sendDialog
      .getByPlaceholder(/invoice #409/i)
      .fill("E2E advisory settlement");
    await sendDialog.getByRole("button", { name: /send \$250\.00 now/i }).click();
    await expect(page.getByText(/sent \$250\.00/i)).toBeVisible();

    // Add Funds modal
    await page.getByRole("button", { name: /add funds/i }).click();
    const depositDialog = page.getByRole("dialog");
    await depositDialog.getByRole("button", { name: /\+\$5,000\.00/i }).click();
    await depositDialog
      .getByRole("button", { name: /deposit \$5,000\.00/i })
      .click();
    await expect(page.getByText(/added \$5,000\.00/i)).toBeVisible();

    // Convert FX modal
    await page.getByRole("button", { name: /convert fx/i }).click();
    const fxDialog = page.getByRole("dialog");
    await fxDialog.getByRole("button", { name: /convert usd to eur/i }).click();
    await expect(page.getByText(/converted \$1,000\.00/i)).toBeVisible();
  });

  test("transfers & FX view: add contact, send wire, FX swap & convert, toggle scheduled payment", async ({
    page,
  }) => {
    await signInAsElena(page);

    await page.locator("aside").getByRole("button", { name: /transfers & fx/i }).click();
    await expect(
      page.getByRole("heading", { name: /transfers & interbank fx/i })
    ).toBeVisible();

    // Add new beneficiary
    await page.getByRole("button", { name: /new contact/i }).click();
    await page.getByPlaceholder(/full name \/ entity/i).fill("Kofi Mensah");
    await page.getByPlaceholder(/bank name/i).fill("Barclays Private");
    await page.getByPlaceholder(/iban \/ handle/i).fill("@kofi.m");
    await page.getByRole("button", { name: /save beneficiary/i }).click();
    await expect(page.getByText(/added kofi mensah/i)).toBeVisible();

    // Send instant wire to newly created beneficiary
    await page.locator('form input[type="number"]').first().fill("300");
    await page.getByPlaceholder(/q4 consulting retainer/i).fill("Wire E2E test");
    await page.getByRole("button", { name: /send \$300\.00 instantly/i }).click();
    await expect(page.getByText(/sent \$300\.00 to kofi mensah/i)).toBeVisible();

    // FX Desk: execute conversion
    await page.getByRole("button", { name: /execute spot conversion/i }).click();
    await expect(page.getByText(/converted \$2,500\.00/i)).toBeVisible();

    // Toggle scheduled payment
    await expect(page.getByText("3 active")).toBeVisible();
    await page
      .getByRole("button", { name: /toggle one57 residential management/i })
      .click();
    await expect(page.getByText("2 active")).toBeVisible();
  });

  test("cards studio: switch card, freeze, adjust limit, toggle controls, and issue new virtual card", async ({
    page,
  }) => {
    await signInAsElena(page);

    await page.locator("aside").getByRole("button", { name: /^cards$/i }).click();
    await expect(
      page.getByRole("heading", { name: /cards studio/i })
    ).toBeVisible();

    // Select second card
    await page.getByRole("button", { name: /cloud & saas subscriptions/i }).click();
    await expect(page.getByText(/activity on ••2910/i)).toBeVisible();

    // Freeze & unfreeze
    await page.getByRole("button", { name: /freeze card immediately/i }).click();
    await expect(
      page.getByRole("button", { name: /unfreeze card ••2910/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /unfreeze card ••2910/i }).click();

    // Adjust monthly spend cap
    const slider = page.locator('input[type="range"]');
    await slider.fill("12000");
    await expect(page.getByText("$12,000.00")).toBeVisible();

    // Toggle security controls
    await page.getByRole("button", { name: /toggle online & e-commerce/i }).click();
    await page
      .getByRole("button", { name: /toggle atm cash withdrawals/i })
      .click();

    // Issue a new virtual card
    await page.getByRole("button", { name: /issue new virtual card/i }).click();
    const cardDialog = page.getByRole("dialog");
    await cardDialog.locator('input[type="text"]').fill("Travel Concierge");
    await cardDialog.locator('input[type="number"]').fill("6000");
    await cardDialog.getByRole("button", { name: /cobalt/i }).click();
    await cardDialog
      .getByRole("button", { name: /^issue virtual card$/i })
      .click();

    await expect(page.getByText(/issued "travel concierge"/i)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /travel concierge/i })
    ).toBeVisible();
  });

  test("investments portfolio: filter asset classes, toggle live feed, buy and sell positions", async ({
    page,
  }) => {
    await signInAsElena(page);

    await page.locator("aside").getByRole("button", { name: /investments/i }).click();
    await expect(
      page.getByRole("heading", { name: /investments portfolio/i })
    ).toBeVisible();

    // Pause live feed to stabilize UI assertions
    await page.getByRole("button", { name: /live market feed active/i }).click();
    await expect(
      page.getByRole("button", { name: /resume live quotes/i })
    ).toBeVisible();

    // Asset class filtering
    await page.getByRole("button", { name: /^crypto$/i }).click();
    await expect(page.getByText("Bitcoin")).toBeVisible();
    await expect(page.getByText("Apple Inc.")).toBeHidden();

    await page.getByRole("button", { name: /^all$/i }).click();
    await expect(page.getByText("NVIDIA Corporation")).toBeVisible();

    // Buy NVDA
    const nvdaRow = page.locator("tr", { hasText: "NVIDIA Corporation" });
    await nvdaRow.getByRole("button", { name: /^buy$/i }).click();
    const buyDialog = page.getByRole("dialog");
    await buyDialog.locator('input[type="number"]').fill("1500");
    await buyDialog.getByRole("button", { name: /execute market buy/i }).click();
    await expect(page.getByText(/bought \$1,500\.00 of nvda/i)).toBeVisible();

    // Sell NVDA
    await nvdaRow.getByRole("button", { name: /^sell$/i }).click();
    const sellDialog = page.getByRole("dialog");
    await sellDialog.locator('input[type="number"]').fill("500");
    await sellDialog.getByRole("button", { name: /execute market sell/i }).click();
    await expect(page.getByText(/sold \$500\.00 of nvda/i)).toBeVisible();
  });

  test("budgets & vaults: edit budget cap, create vault, deposit and withdraw", async ({
    page,
  }) => {
    await signInAsElena(page);

    await page
      .locator("aside")
      .getByRole("button", { name: /budgets & vaults/i })
      .click();
    await expect(
      page.getByRole("heading", { name: /budgets & high-yield vaults/i })
    ).toBeVisible();

    // Edit Housing budget cap inline
    const housingCard = page
      .locator("div.rounded-2xl", { hasText: "Housing" })
      .first();
    await housingCard.getByTitle(/edit monthly budget cap/i).click();
    await housingCard.locator('input[type="number"]').fill("6000");
    await housingCard.locator("button").click();
    await expect(page.getByText(/monthly budget updated/i)).toBeVisible();
    await expect(housingCard).toContainText("$6,000.00");

    // Create a new savings vault
    await page.getByRole("button", { name: /new savings vault/i }).click();
    const vaultDialog = page.getByRole("dialog");
    await vaultDialog.locator('input[type="text"]').fill("Alpine Chalet");
    const numberInputs = vaultDialog.locator('input[type="number"]');
    await numberInputs.nth(0).fill("80000");
    await numberInputs.nth(1).fill("3000");
    await vaultDialog.getByRole("button", { name: /^create vault$/i }).click();
    await expect(page.getByText(/created vault "alpine chalet"/i)).toBeVisible();

    // Deposit and withdraw on Alpine Chalet vault
    const chaletCard = page
      .locator("div.surface-card", { hasText: "Alpine Chalet" })
      .first();
    await expect(chaletCard).toContainText("$3,000.00");

    await chaletCard.getByRole("button", { name: /deposit/i }).click();
    const depositDialog = page.getByRole("dialog");
    await depositDialog.locator('input[type="number"]').fill("1000");
    await depositDialog.getByRole("button", { name: /confirm deposit/i }).click();
    await expect(chaletCard).toContainText("$4,000.00");

    await chaletCard.getByRole("button", { name: /withdraw/i }).click();
    const withdrawDialog = page.getByRole("dialog");
    await withdrawDialog.locator('input[type="number"]').fill("500");
    await withdrawDialog
      .getByRole("button", { name: /confirm withdrawal/i })
      .click();
    await expect(chaletCard).toContainText("$3,500.00");
  });

  test("transactions ledger, receipt drawer edits, CSV export, command palette & demo reset", async ({
    page,
  }) => {
    await signInAsElena(page);

    await page.locator("aside").getByRole("button", { name: /^ledger$/i }).click();
    await expect(
      page.getByRole("heading", { name: /transactions ledger/i })
    ).toBeVisible();

    // Search filter
    const searchInput = page.getByPlaceholder(/search merchant/i);
    await searchInput.fill("Vercel Enterprise");
    await expect(page.getByText("Vercel Enterprise")).toBeVisible();
    await expect(page.getByText("Le Bernardin")).toBeHidden();

    // Edit transaction via Receipt Drawer
    await page.getByText("Vercel Enterprise").click();
    const drawer = page.getByRole("dialog", {
      name: /transaction receipt details/i,
    });
    await expect(drawer).toBeVisible();
    await drawer
      .getByPlaceholder(/add accounting note/i)
      .fill("Q4 infrastructure audit");
    await drawer.getByRole("button", { name: /save changes/i }).click();
    await expect(page.getByText(/transaction updated/i)).toBeVisible();
    await drawer.getByRole("button", { name: /close receipt/i }).click();
    await expect(drawer).toBeHidden();
    await expect(
      page.getByRole("table").getByText("Q4 infrastructure audit")
    ).toBeVisible();

    // Clear search, test sort & category filter
    await searchInput.fill("");
    await page.getByRole("button", { name: /sort: newest/i }).click();
    await expect(
      page.getByRole("button", { name: /sort: largest/i })
    ).toBeVisible();

    // Export CSV
    await page.getByRole("button", { name: /export csv/i }).click();
    await expect(page.getByText(/csv statement exported/i)).toBeVisible();

    // Command Palette navigation back to Overview
    await page.keyboard.press("Control+k");
    const palette = page.getByRole("dialog", { name: /command palette/i });
    await expect(palette).toBeVisible();
    await palette.getByPlaceholder(/type a command/i).fill("Overview");
    await palette
      .getByRole("button", { name: /go to overview dashboard/i })
      .click();
    await expect(
      page.getByRole("heading", { name: /good evening, elena/i })
    ).toBeVisible();

    // Reset Demo Balances
    await page
      .locator("aside")
      .getByRole("button", { name: /reset demo balances/i })
      .click();
    await expect(page.getByText(/demo state restored/i)).toBeVisible();
  });

  test("OAuth 2.0 + PKCE: denied consent error, Google sign-in, and GitHub link/unlink in Security Center", async ({
    page,
  }) => {
    await page.goto("/login");

    // 1. Start Google OAuth and deny consent -> returns to /login with error
    await page.getByRole("button", { name: /google/i }).click();
    await expect(
      page.getByRole("heading", { name: /continue with google/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /deny access/i }).click();
    await expect(page).toHaveURL(/\/login\?error=oauth_denied/);
    await expect(
      page.locator('[role="alert"]:not(#__next-route-announcer__)')
    ).toContainText(/cancelled or denied/i);

    // 2. Complete Google OAuth sign-in as Alex Rivera
    await page.getByRole("button", { name: /google/i }).click();
    await page.getByRole("button", { name: /alex rivera/i }).click();
    await page.getByRole("button", { name: /authorize & continue/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { name: /good evening, alex/i })
    ).toBeVisible();

    // 3. Open Security & Auth -> verify Google OAuth session & link GitHub
    await page
      .locator("aside")
      .getByRole("button", { name: /security & auth/i })
      .click();
    await expect(
      page.getByRole("heading", { name: /security & authentication/i })
    ).toBeVisible();
    await expect(page.getByText(/session method: google oauth 2\.0/i)).toBeVisible();

    await page.getByRole("button", { name: /^connect$/i }).click();
    await expect(
      page.getByRole("heading", { name: /continue with github/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /authorize & continue/i }).click();
    await expect(page).toHaveURL(/tab=security/);
    await expect(
      page.getByRole("heading", { name: /security & authentication/i })
    ).toBeVisible();
    await expect(page.getByText("Connected", { exact: true })).toHaveCount(2);

    // 4. Disconnect GitHub
    await page.getByRole("button", { name: /disconnect/i }).last().click();
    await expect(page.getByText(/disconnected github/i)).toBeVisible();
  });

  test("2FA (TOTP): enable authenticator, enforce login challenge with TOTP & backup code, and disable", async ({
    page,
  }) => {
    const email = `mfa.${Date.now()}@aurelia.finance`;
    const pass = "StrongMfaPass2026!";

    // 1. Register fresh user
    await page.goto("/login");
    await page.getByRole("tab", { name: /create account/i }).click();
    await page.getByLabel(/full name/i).fill("Amara Osei");
    await page.getByLabel(/email address/i).fill(email);
    await page.getByLabel(/^password$/i).fill(pass);
    await page.getByRole("button", { name: /^create account$/i }).click();
    await expect(page).toHaveURL(/\/$/);

    // 2. Navigate to Security & Auth and set up TOTP 2FA
    await page
      .locator("aside")
      .getByRole("button", { name: /security & auth/i })
      .click();
    await page.getByRole("button", { name: /set up authenticator 2fa/i }).click();
    const secretEl = page.getByTestId("totp-secret");
    await expect(secretEl).toBeVisible();
    const secret = (await secretEl.textContent())!.trim();

    const code = generateTotpCode(secret);
    await page.getByLabel(/step 2/i).fill(code);
    await page.getByRole("button", { name: /activate 2fa/i }).click();

    // Capture generated backup codes
    const backupContainer = page.getByTestId("backup-codes");
    await expect(backupContainer).toBeVisible();
    const backupCodes = await backupContainer.locator("code").allTextContents();
    expect(backupCodes).toHaveLength(8);

    // 3. Sign out -> sign in -> must hit 2FA verification step
    await page.locator("aside").getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel(/email address/i).fill(email);
    await page.getByLabel(/^password$/i).fill(pass);
    await page.getByRole("button", { name: /^sign in$/i }).click();

    await expect(
      page.getByRole("heading", { name: /two-factor verification/i })
    ).toBeVisible();

    // Invalid code rejected
    await page.getByLabel(/authenticator or recovery code/i).fill("000000");
    await page.getByRole("button", { name: /verify & continue/i }).click();
    await expect(
      page.locator('[role="alert"]:not(#__next-route-announcer__)')
    ).toContainText(/invalid authenticator/i);

    // Valid TOTP code signs in
    await page
      .getByLabel(/authenticator or recovery code/i)
      .fill(generateTotpCode(secret));
    await page.getByRole("button", { name: /verify & continue/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { name: /good evening, amara/i })
    ).toBeVisible();

    // 4. Sign out -> sign in using a single-use backup code
    await page.locator("aside").getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel(/email address/i).fill(email);
    await page.getByLabel(/^password$/i).fill(pass);
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(
      page.getByRole("heading", { name: /two-factor verification/i })
    ).toBeVisible();
    await page.getByLabel(/authenticator or recovery code/i).fill(backupCodes[0]);
    await page.getByRole("button", { name: /verify & continue/i }).click();
    await expect(page).toHaveURL(/\/$/);

    // 5. Verify backup codes count is 7/8 and disable 2FA
    await page
      .locator("aside")
      .getByRole("button", { name: /security & auth/i })
      .click();
    await expect(page.getByText("7 / 8")).toBeVisible();
    await page
      .getByRole("button", { name: /disable two-factor authentication/i })
      .click();
    await page.getByLabel(/confirm with a 6-digit totp code/i).fill(pass);
    await page.getByRole("button", { name: /confirm disable/i }).click();
    await expect(page.getByText("2FA Not Enabled")).toBeVisible();
  });

  test("Passkeys (WebAuthn): register via real CDP virtual authenticator, sign in passwordlessly, and revoke", async ({
    page,
    context,
  }) => {
    // Attach a real Chromium CTAP2 platform virtual authenticator
    const cdp = await context.newCDPSession(page);
    await cdp.send("WebAuthn.enable");
    await cdp.send("WebAuthn.addVirtualAuthenticator", {
      options: {
        protocol: "ctap2",
        transport: "internal",
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    });

    const email = `passkey.${Date.now()}@aurelia.finance`;

    // 1. Register fresh user
    await page.goto("/login");
    await page.getByRole("tab", { name: /create account/i }).click();
    await page.getByLabel(/full name/i).fill("Julian Mercer");
    await page.getByLabel(/email address/i).fill(email);
    await page.getByLabel(/^password$/i).fill("PasskeyVault2026!");
    await page.getByRole("button", { name: /^create account$/i }).click();
    await expect(page).toHaveURL(/\/$/);

    // 2. Register a Passkey in Security & Auth
    await page
      .locator("aside")
      .getByRole("button", { name: /security & auth/i })
      .click();
    await page.getByLabel(/passkey device name/i).fill("Playwright Touch ID");
    await page.getByRole("button", { name: /register passkey/i }).click();
    await expect(page.getByText("Playwright Touch ID")).toBeVisible();

    // 3. Sign out and sign back in passwordlessly with Passkey
    await page.locator("aside").getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel(/email address/i).fill(email);
    await page.getByRole("button", { name: /sign in with passkey/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { name: /good evening, julian/i })
    ).toBeVisible();

    // 4. Confirm Passkey session badge and revoke passkey
    await page
      .locator("aside")
      .getByRole("button", { name: /security & auth/i })
      .click();
    await expect(page.getByText(/session method: webauthn passkey/i)).toBeVisible();
    await page.getByRole("button", { name: /revoke playwright touch id/i }).click();
    await expect(page.getByText(/no passkeys registered yet/i)).toBeVisible();
  });
});
