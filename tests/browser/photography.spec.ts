import { randomUUID } from "node:crypto";
import { test, expect, type Page } from "@playwright/test";

async function register(page: Page, email: string, password: string) {
  if (await page.getByRole("button", { name: "Meet your planner" }).count())
    await page.getByRole("button", { name: "Meet your planner" }).click();
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Create your account", exact: true })
    .click();
}

test("photography handoff from discovery through manual contact and existing options", async ({
  browser,
}) => {
  const id = randomUUID().slice(0, 8),
    password = "Fictional-" + randomUUID();
  const owner = await browser.newContext(),
    partner = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
  const a = await owner.newPage(),
    b = await partner.newPage();
  const email = "photo.partner." + id + "@example.test";
  await a.goto("/");
  await expect(
    a.getByRole("button", { name: "Meet your planner" }),
  ).toBeVisible();
  await register(a, "photo.owner." + id + "@example.test", password);
  await a
    .getByLabel("Your names or wedding nickname")
    .fill("Mara & Ellis");
  await a.getByRole("button", { name: "Start our consultation" }).click();
  await a.getByLabel("We just got engaged").check();
  await a.getByRole("button", { name: "Save and continue" }).click();
  await a.getByRole("button", { name: "Classic elegance" }).click();
  await a.getByRole("button", { name: "Save and continue" }).click();
  await a.getByLabel("What matters most to you?").fill("Candid photography");
  await a.getByRole("button", { name: "Save and continue" }).click();
  await a.getByLabel("City or region").fill("Madison");
  await a.getByLabel("Season or rough timing").fill("Autumn");
  await a.getByRole("button", { name: "Save and continue" }).click();
  await a.getByRole("button", { name: "Skip for now" }).click();
  await a.getByRole("button", { name: "Skip for now" }).click();
  await a.getByRole("button", { name: "Build our wedding plan" }).click();
  await a.getByRole("button", { name: "Wedding profile", exact: true }).click();
  await a.getByLabel("Partner’s email").fill(email);
  await a.getByRole("button", { name: "Create invitation link" }).click();
  const ticket = await a.getByLabel("Share this link").inputValue();
  await a
    .getByLabel("What can I take care of for you?")
    .fill("Find our photographer");
  await a.getByRole("button", { name: "Ask your planner" }).click();
  await a.getByRole("button", { name: "Open photography brief" }).click();
  await expect(a.getByText(/I’ll use Autumn in Madison/)).toBeVisible();
  await a.getByLabel("Photography budget").fill("2500");
  await a.getByLabel("Hours of coverage").fill("8");
  await a.getByRole("button", { name: "Add an excluded studio" }).click();
  await a.getByLabel("Studio name", { exact: true }).fill("Orchard Street");
  await a.getByLabel("Reason", { exact: true }).fill("Previously ruled out");
  const accepted = a.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/photography"),
  );
  await a.getByRole("button", { name: "Start photographer research" }).click();
  expect((await accepted).status()).toBe(202);
  await owner.close();
  await b.goto(ticket);
  await register(b, email, password);
  await b.getByRole("button", { name: "Accept partner invitation" }).click();
  await b.getByRole("button", { name: "Photography", exact: true }).click();
  await expect(
    b.getByRole("heading", { name: "Your shortlist" }),
  ).toBeVisible();
  const cards = b.getByRole("article");
  await expect(cards).toHaveCount(2);
  await expect(cards.first()).toContainText("Fictional studio");
  await expect(cards.first()).toContainText("Unconfirmed");
  await expect(
    b.getByRole("heading", { name: "Orchard Street Pictures" }),
  ).toHaveCount(0);
  const linden = cards.filter({
    has: b.getByRole("heading", { name: "Linden Frame Studio" }),
  });
  await expect(linden).toContainText("Published starting price");
  await linden.getByRole("checkbox").check();
  await b.getByRole("button", { name: "Prepare 1 inquiry" }).click();
  await linden
    .getByText("Inquiry for Linden Frame Studio", { exact: true })
    .click();
  await expect(linden.locator(".inquiry")).toContainText("8 hours");
  await expect(linden.locator(".inquiry")).toContainText("Autumn in Madison");
  await expect(linden.locator(".inquiry")).toContainText("travel");
  await linden.getByLabel("How did you contact").selectOption("Email");
  await linden.getByRole("button", { name: "Record manual contact" }).click();
  await expect(
    b.getByRole("heading", { name: "Waiting for replies" }),
  ).toBeVisible();
  await b.reload();
  await expect(b.getByText(/Waiting on Linden Frame Studio/)).toBeVisible();
  await b.getByRole("button", { name: "Photography", exact: true }).click();
  await expect(linden).toContainText(email);
  expect(
    await b.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);

  await b.getByText("Close this search", { exact: true }).click();
  await b.getByRole("button", { name: "Close photographer search" }).click();
  await b.getByLabel("We already have names").check();
  await b
    .getByLabel("Photographer names")
    .fill("Fictional Birch House\nFictional Silver Studio");
  await b.getByLabel("We already have quotes", { exact: true }).check();
  await b
    .getByLabel("Quote from Fictional Birch House")
    .fill("Eight hours for USD 2,400, including travel.");
  await b.getByRole("button", { name: "Review our options" }).click();
  await expect(cards).toHaveCount(2);
  const supplied = cards.filter({
    has: b.getByRole("heading", { name: "Fictional Birch House" }),
  });
  await expect(supplied).toContainText("Your existing option");
  await expect(supplied).toContainText(
    "Eight hours for USD 2,400, including travel.",
  );
  await supplied.getByRole("checkbox").check();
  await b.getByRole("button", { name: "Prepare 1 inquiry" }).click();
  await expect(
    supplied.getByText("Inquiry for Fictional Birch House", { exact: true }),
  ).toBeVisible();
  await partner.close();
});
