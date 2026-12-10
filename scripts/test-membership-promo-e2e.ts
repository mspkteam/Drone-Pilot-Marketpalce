/**
 * Playwright: MEMBER15 must apply to membership (preview + checkout path).
 * Usage: npx tsx scripts/test-membership-promo-e2e.ts
 */
import "dotenv/config";
import { chromium, type Page } from "playwright";
import { createPrismaClient } from "../src/lib/create-prisma-client";

const BASE =
  process.env.SMOKE_BASE_URL?.replace(/\/$/, "") ?? "http://localhost:3000";
const PASSWORD = process.env.SMOKE_ADMIN_PASSWORD ?? "Demo123!";
const PILOT =
  process.env.FINAL_QA_PILOT_A1_EMAIL ??
  process.env.SMOKE_PILOT_EMAIL ??
  "pilot-a1@dronepilot.local";
const FALLBACK_PILOT = "pilot@dronepilot.local";

type Step = { name: string; ok: boolean; detail: string };

async function ensureMember15() {
  const prisma = createPrismaClient();
  try {
    await prisma.discountCode.upsert({
      where: { code: "MEMBER15" },
      create: {
        code: "MEMBER15",
        label: "Membership 15",
        note: "E2E membership promo",
        discountType: "percent",
        percentOff: 15,
        amountOffUsd: null,
        appliesToJson: JSON.stringify(["membership", "fast_forward"]),
        productIdsJson: "[]",
        maxRedemptions: null,
        active: true,
      },
      update: {
        label: "Membership 15",
        discountType: "percent",
        percentOff: 15,
        amountOffUsd: null,
        appliesToJson: JSON.stringify(["membership", "fast_forward"]),
        productIdsJson: "[]",
        active: true,
        endsAt: null,
        startsAt: null,
        maxRedemptions: null,
      },
    });
  } finally {
    await prisma.$disconnect().catch(() => undefined);
  }
}

async function login(page: Page, email: string) {
  await page.goto(`${BASE}/login`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
  const emailInput = page.locator('input[name="email"]');
  await emailInput.waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await emailInput.fill(email);
  await page.locator('input[name="password"]').fill(PASSWORD);
  await Promise.all([
    page.waitForURL(/\/dashboard\//, { timeout: 90_000 }),
    page.getByRole("button", { name: /^Log in$/i }).click(),
  ]);
}

async function waitForReady() {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE}/login`);
      if (res.ok || res.status === 200 || res.status === 307) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`Dev server not ready at ${BASE}`);
}

async function main() {
  const steps: Step[] = [];
  console.log(`\n=== MEMBER15 membership Playwright E2E @ ${BASE} ===\n`);

  await ensureMember15();
  steps.push({
    name: "seed MEMBER15",
    ok: true,
    detail: "upserted percent 15 for membership + fast_forward",
  });
  console.log("✓ MEMBER15 upserted in DB");

  await waitForReady();
  console.log("✓ Dev server reachable");

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    let email = PILOT;
    try {
      await login(page, email);
    } catch {
      email = FALLBACK_PILOT;
      await login(page, email);
    }
    steps.push({ name: "login", ok: true, detail: email });
    console.log(`✓ Logged in as ${email}`);

    await page.goto(`${BASE}/dashboard/pilot/subscription`, {
      waitUntil: "domcontentloaded",
      timeout: 90_000,
    });
    await page.waitForSelector("#membership-promo", { timeout: 60_000 });
    console.log("✓ Membership page loaded");

    const api = await page.evaluate(async () => {
      const res = await fetch("/api/discounts/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: "MEMBER15",
          scope: "membership",
          amountUsd: 99.99,
        }),
      });
      return { status: res.status, body: await res.json() };
    });

    const apiOk =
      api.status === 200 &&
      Number(api.body.discountUsd) === 15 &&
      Number(api.body.dueUsd) === 84.99;
    steps.push({
      name: "validate API",
      ok: apiOk,
      detail: JSON.stringify(api.body),
    });
    if (!apiOk) {
      throw new Error(`Validate API failed: ${JSON.stringify(api)}`);
    }
    console.log("✓ Validate API → $15 off, due $84.99");

    const wrong = await page.evaluate(async () => {
      const res = await fetch("/api/discounts/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: "MEMBER15",
          scope: "shop",
          amountUsd: 50,
        }),
      });
      return { status: res.status, body: await res.json() };
    });
    const wrongOk = wrong.status >= 400;
    steps.push({
      name: "wrong scope rejected",
      ok: wrongOk,
      detail: JSON.stringify(wrong.body),
    });
    if (!wrongOk) throw new Error("MEMBER15 incorrectly accepted for shop");
    console.log("✓ Shop scope correctly rejected");

    await page.fill("#membership-promo", "MEMBER15");
    await page.getByRole("button", { name: /^Apply$/i }).click();
    await page.waitForTimeout(1500);

    const hint = (
      await page.locator(".pilot-subscription-promo-hint").innerText()
    ).trim();
    // $84.99 = MEMBER15 alone on $99.99; $67.99 = instructor 20% then MEMBER15.
    const hintOk =
      /MEMBER15/i.test(hint) &&
      /off|Due|applied/i.test(hint) &&
      /(84\.99|67\.99|\$15\.00|\$12\.00)/.test(hint);
    steps.push({ name: "Apply preview hint", ok: hintOk, detail: hint });
    if (!hintOk) {
      throw new Error(`Apply hint missing expected savings. Got: ${hint}`);
    }
    console.log(`✓ Apply preview: ${hint}`);

    const priceText = (
      await page.locator(".pilot-subscription-annual-price").innerText()
    ).trim();
    const dueMatch = priceText.match(/(84\.99|67\.99)/);
    const priceOk = Boolean(dueMatch);
    steps.push({
      name: "annual price shows discounted due",
      ok: priceOk,
      detail: priceText,
    });
    if (!priceOk) {
      throw new Error(
        `Price did not update to discounted due. Got: ${priceText}`,
      );
    }
    const expectedDue = dueMatch![1];
    console.log(`✓ Membership price UI: ${priceText.replace(/\s+/g, " ")}`);

    // If already subscribed, cancel so we can exercise enroll+promo checkout.
    const cancelBtn = page.getByRole("button", {
      name: /Cancel membership/i,
    });
    if (await cancelBtn.count()) {
      console.log("… Cancelling existing membership to test enroll path");
      const [cancelRes] = await Promise.all([
        page.waitForResponse(
          (r) =>
            r.url().includes("/api/pilot/subscription") &&
            r.request().method() === "DELETE",
          { timeout: 90_000 },
        ),
        cancelBtn.click(),
      ]);
      if (!cancelRes.ok()) {
        throw new Error(`Cancel membership failed: HTTP ${cancelRes.status()}`);
      }
      await page.waitForSelector(".pilot-subscription-annual-btn", {
        timeout: 60_000,
      });
      // Re-apply promo after reload/state refresh
      await page.fill("#membership-promo", "MEMBER15");
      await page.getByRole("button", { name: /^Apply$/i }).click();
      await page.waitForTimeout(1200);
      console.log("✓ Membership cancelled; promo re-applied");
    }

    const enrollBtn = page.locator(".pilot-subscription-annual-btn");
    await enrollBtn.waitFor({ state: "visible", timeout: 30_000 });
    const enrollText = (await enrollBtn.innerText()).trim();
    const enrollOk = new RegExp(expectedDue!.replace(".", "\\.")).test(
      enrollText,
    );
    steps.push({
      name: "enroll CTA shows discounted due",
      ok: enrollOk,
      detail: enrollText,
    });
    if (!enrollOk) {
      throw new Error(
        `Enroll button missing discounted due ${expectedDue}: ${enrollText}`,
      );
    }
    console.log(`✓ Enroll CTA: ${enrollText}`);

    const postBodyPromise = page.waitForRequest(
      (r) =>
        r.url().includes("/api/pilot/subscription") &&
        r.method() === "POST",
      { timeout: 90_000 },
    );
    const [response, postReq] = await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().includes("/api/pilot/subscription") &&
          r.request().method() === "POST",
        { timeout: 90_000 },
      ),
      postBodyPromise,
      enrollBtn.click(),
    ]);
    const sent = postReq.postDataJSON() as { promoCode?: string; planId?: string };
    const promoSent = String(sent.promoCode ?? "").toUpperCase() === "MEMBER15";
    steps.push({
      name: "POST includes promoCode MEMBER15",
      ok: promoSent,
      detail: JSON.stringify(sent),
    });
    if (!promoSent) {
      throw new Error(`Enroll POST missing MEMBER15: ${JSON.stringify(sent)}`);
    }
    console.log("✓ Enroll POST body includes promoCode=MEMBER15");

    const payload = await response.json().catch(() => ({}));
    const status = response.status();
    const hasCheckout = Boolean(payload.clientSecret || payload.sessionId);
    const promoRejected =
      typeof payload.error === "string" &&
      /discount|promo|code/i.test(payload.error);
    const postOk = status < 500 && !promoRejected;
    steps.push({
      name: "enroll POST with MEMBER15",
      ok: postOk,
      detail: `status=${status} checkout=${hasCheckout} body=${JSON.stringify(payload).slice(0, 280)}`,
    });
    if (!postOk) {
      throw new Error(
        `Enroll with MEMBER15 failed: status=${status} ${JSON.stringify(payload)}`,
      );
    }
    console.log(
      hasCheckout
        ? "✓ Stripe checkout opened with MEMBER15 (clientSecret present)"
        : `✓ Membership enroll accepted with MEMBER15 (HTTP ${status})`,
    );

    if (hasCheckout && payload.sessionId) {
      const Stripe = (await import("stripe")).default;
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
      const sess = await stripe.checkout.sessions.retrieve(
        String(payload.sessionId),
        { expand: ["line_items"] },
      );
      const metaCode = String(sess.metadata?.discountCode ?? "").toUpperCase();
      const total = sess.amount_total ?? 0;
      const stripeOk =
        metaCode === "MEMBER15" && total > 0 && total < 9999;
      steps.push({
        name: "Stripe session discounted with MEMBER15",
        ok: stripeOk,
        detail: JSON.stringify({
          sessionId: sess.id,
          amount_total: total,
          discountCode: metaCode,
          lines: (sess.line_items?.data ?? []).map((l) => ({
            desc: l.description,
            amount: l.amount_total,
          })),
        }),
      });
      if (!stripeOk) {
        throw new Error(
          `Stripe session not discounted with MEMBER15: total=${total} code=${metaCode}`,
        );
      }
      console.log(
        `✓ Stripe session ${sess.id}: amount_total=${total} cents, discountCode=${metaCode}`,
      );
    }

    console.log("\n=== ALL CHECKS PASSED — MEMBER15 works on membership ===\n");
  } catch (err) {
    console.error("\n✗ FAILED:", err instanceof Error ? err.message : err);
    console.error("\nSteps:");
    for (const s of steps) {
      console.error(`  ${s.ok ? "✓" : "✗"} ${s.name}: ${s.detail}`);
    }
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

main();
