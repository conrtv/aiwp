import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");

async function register(page: Page, email: string, password: string) {
  if (await page.getByRole("button", { name: "Meet your planner" }).count())
    await page.getByRole("button", { name: "Meet your planner" }).click();
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Create your account", exact: true })
    .click();
}
test("partners delegate, leave, review and share the approved plan", async ({
  browser,
  request,
}) => {
  const key = randomUUID().slice(0, 8);
  const ownerEmail = "rowan." + key + "@example.test",
    partnerEmail = "jules." + key + "@example.test";
  const password = "Fictional-" + randomUUID();
  const name = "Rowan & Jules";
  const owner = await browser.newContext(),
    partner = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
  const a = await owner.newPage(),
    b = await partner.newPage();
  await a.goto("/");
  await expect(
    a.getByRole("button", { name: "Meet your planner" }),
  ).toBeVisible();
  await a.screenshot({ path: test.info().outputPath("meet-your-planner.png") });
  await register(a, ownerEmail, password);
  await a.getByLabel("Your names or wedding nickname").fill(name);
  await a.getByRole("button", { name: "Start our consultation" }).click();
  await a.getByLabel("We’ve already started planning").check();
  await a.getByRole("button", { name: "Save and continue" }).click();
  await a.getByLabel("Venue booked").check();
  await a.getByRole("button", { name: "Save and continue" }).click();
  await expect(a.getByLabel("Season or rough timing")).toBeVisible();
  await a.reload();
  await a.getByLabel("Season or rough timing").fill("Autumn");
  await a.getByRole("button", { name: "Save and continue" }).click();
  await a.getByLabel("Target budget").fill("25000");
  await a.getByRole("button", { name: "Save and continue" }).click();
  await a.getByLabel("What matters most to you?").fill("Candid photos");
  await a.getByRole("button", { name: "Save and continue" }).click();
  await a.getByRole("button", { name: "Romantic garden" }).click();
  await a.getByRole("button", { name: "Save and continue" }).click();
  await expect(
    a.getByRole("heading", { name: "Shall I put your first plan together?" }),
  ).toBeVisible();
  await a.screenshot({
    path: test.info().outputPath("consultation-handoff.png"),
  });
  await a.getByRole("button", { name: "Wedding profile", exact: true }).click();
  await expect(a.getByLabel("Venue booked")).toBeChecked();
  await a.getByLabel("We paid a deposit").check();
  await a.getByRole("button", { name: "Save wedding details" }).click();
  await expect(
    a.getByRole("status").filter({ hasText: "Changes saved" }),
  ).toBeVisible();
  await a.getByLabel("Partner’s email").fill(partnerEmail);
  await a.getByRole("button", { name: "Create invitation link" }).click();
  const link = await a.getByLabel("Share this link").inputValue();
  await b.goto(link);
  await register(b, partnerEmail, password);
  await b.getByRole("button", { name: "Accept partner invitation" }).click();
  await expect(
    b.getByRole("heading", { name: "Shall I put your first plan together?" }),
  ).toBeVisible();
  await a.getByRole("button", { name: "Home", exact: true }).click();
  await a.getByRole("button", { name: "Continue consultation" }).click();
  const receipt = a.waitForResponse(
    (r) => r.url().endsWith("/jobs") && r.request().method() === "POST",
  );
  await a.getByRole("button", { name: "Build our wedding plan" }).click();
  expect((await receipt).status()).toBe(202);
  await owner.close();
  await b.reload();
  await b
    .getByLabel("Which booking did your deposit secure?")
    .selectOption("catering");
  await b.getByRole("button", { name: "Answer and resume" }).click();
  await expect(
    b.getByRole("heading", { name: "Your wedding roadmap is ready." }),
  ).toBeVisible();
  await b.screenshot({ path: test.info().outputPath("mobile-briefing.png") });
  await b
    .getByRole("button", { name: /Review \d+ suggested changes/ })
    .click({ timeout: 35000 });
  await expect(b.getByLabel("Add · budget")).toBeChecked();
  await expect(b.getByLabel("Add · guests")).toBeChecked();
  await expect(b.getByLabel("Add · venue")).toHaveCount(0);
  await expect(b.getByLabel("Add · catering")).toHaveCount(0);
  const custom = "Compare candid photography portfolios";
  const photo = b
    .locator(".proposal-row")
    .filter({ has: b.getByText("Add · photography", { exact: true }) });
  await b.getByText("Suggested starting budget", { exact: true }).click();
  await expect(b.getByText("$12,500.00", { exact: true })).toBeVisible();
  await photo.getByText("Adjust this milestone").click();
  await photo.getByLabel("Task title").fill(custom);
  await b.getByRole("button", { name: /Approve \d+ tasks/ }).click();
  await expect(b.getByRole("heading", { name: custom })).toBeVisible();
  await b.getByRole("button", { name: "Edit " + custom }).click();
  await b.getByLabel("Mark complete").check();
  await b.getByRole("button", { name: "Save task" }).click();
  await expect(b.locator(".plan-summary")).toContainText("1 complete");
  expect(
    await b.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const returning = await browser.newContext(),
    back = await returning.newPage();
  await back.goto("/");
  await back.getByRole("button", { name: "Sign in", exact: true }).click();
  await back.getByLabel("Email address").fill(ownerEmail);
  await back.getByLabel("Password").fill(password);
  await back.getByRole("button", { name: "Open my planner" }).click();
  await back.getByRole("button", { name: "Our plan", exact: true }).click();
  await expect(back.getByRole("heading", { name: custom })).toBeVisible();
  await expect(back.locator(".plan-summary")).toContainText("1 complete");
  await back.getByRole("button", { name: "Activity", exact: true }).click();
  await expect(
    back
      .getByRole("listitem")
      .filter({ hasText: /Approved [0-9]+ proposed tasks/ }),
  ).toContainText(partnerEmail);

  // Exercise the production authentication dependency and a direct resource-ID request.
  const outsiderEmail = "outsider." + key + "@example.test";
  const auth = await request.post(
    process.env.SUPABASE_URL + "/auth/v1/signup",
    {
      headers: { apikey: process.env.SUPABASE_ANON_KEY! },
      data: { email: outsiderEmail, password },
    },
  );
  expect(auth.ok()).toBe(true);
  const token = (await auth.json()).access_token;
  const jobPath = new URL((await receipt).url()).pathname;
  const weddingPath = jobPath.slice(0, -"/jobs".length);
  const api = process.env.NEXT_PUBLIC_API_URL;
  expect(
    (
      await request.get(api + weddingPath, {
        headers: { Authorization: "Bearer " + token },
      })
    ).status(),
  ).toBe(404);
  expect(
    (
      await request.put(api + weddingPath + "/profile", {
        headers: { Authorization: "Bearer " + token },
        data: { revision: 0, profile: {} },
      })
    ).status(),
  ).toBe(404);
  expect((await request.get(api + weddingPath)).status()).toBe(401);
  if (process.env.EXPO_TEST_URL) {
    await back.goto(process.env.EXPO_TEST_URL);
    await expect(back.getByText(/Online · deterministic/)).toBeVisible();
    await back.getByLabel("Email address").fill(ownerEmail);
    await back.getByLabel("Password").fill(password);
    await back.getByRole("button", { name: "Open my weddings" }).click();
    await expect(back.getByText(name, { exact: true })).toBeVisible();
  }
  await returning.close();
  await partner.close();
});
