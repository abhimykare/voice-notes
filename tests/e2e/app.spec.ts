import { expect, test } from "@playwright/test";

test("loads the MemoraVoice AI app shell and install metadata", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/MemoraVoice AI/i);
  await expect(
    page.getByRole("heading", { name: /Speak the moment/i }),
  ).toBeVisible();
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    "href",
    "/manifest.webmanifest",
  );
});

test("renders the real sign-in form and reports an unavailable backend", async ({
  page,
}) => {
  await page.goto("/sign-in?next=/app%3Fview%3Dmemories");

  await expect(
    page.getByRole("heading", { name: "Return to your story" }),
  ).toBeVisible();
  await page.getByLabel("Email address").fill("mira@example.com");
  await page.locator('input[name="password"]').fill("not-a-real-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: /\S/ }),
  ).toBeVisible();
});

test("creates a typed voice-memory fallback in the interactive demo", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: undefined,
    });
  });
  await page.goto("/demo");

  await page.getByRole("button", { name: "Capture a memory" }).click();
  await page.getByRole("button", { name: "Start recording" }).click();
  await expect(
    page.getByRole("heading", { name: "We couldn’t hear you yet" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Type instead" }).click();
  await page.getByLabel("Title").fill("A small E2E memory");
  await page
    .getByLabel("Transcript")
    .fill("I paused to notice a calm and beautiful moment today.");
  await page.getByRole("button", { name: "Save this memory" }).click();

  await expect(
    page.getByRole("heading", { name: "Saved in this demo" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Memory timeline" }),
  ).toBeVisible({ timeout: 5_000 });
  await expect(page.getByText("A small E2E memory", { exact: true })).toBeVisible();
});

test("searches the timeline and persists settings with Zustand", async ({
  page,
}) => {
  await page.goto("/demo?view=memories");

  await page
    .getByPlaceholder("Search a feeling, place, or moment")
    .fill("balcony");
  await expect(page.getByText("Morning light on the balcony", { exact: true })).toBeVisible();

  await page.locator("button:visible").filter({ hasText: "Settings" }).first().click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await page.getByRole("button", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByLabel("Voice language").selectOption("hi-IN");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator("button:visible").filter({ hasText: "Settings" }).first().click();
  await expect(page.getByRole("button", { name: "Dark" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByLabel("Voice language")).toHaveValue("hi-IN");
});

test("offers focused AI help without changing a memory automatically", async ({
  page,
}) => {
  await page.goto("/demo/memories/morning-light");

  await page.getByRole("button", { name: "What mattered?" }).click();
  await expect(
    page.getByRole("heading", { name: "A feeling worth noticing" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Hear reflection" })).toBeVisible();

  await page.getByRole("button", { name: "Edit memory" }).click();
  await page.getByRole("button", { name: "Polish title & summary" }).click();
  await expect(
    page.getByText("A sample title suggestion was added. Demo edits stay on this device."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Save changes" })).toBeVisible();
});

test("publishes crawler discovery routes", async ({ request }) => {
  const robotsResponse = await request.get("/robots.txt");
  const sitemapResponse = await request.get("/sitemap.xml");

  expect(robotsResponse.ok()).toBe(true);
  expect(await robotsResponse.text()).toContain(
    "Sitemap: https://memoravoiceai.vercel.app/sitemap.xml",
  );
  expect(sitemapResponse.ok()).toBe(true);
  expect(await sitemapResponse.text()).toContain(
    "https://memoravoiceai.vercel.app",
  );
});

test("shows useful offline navigation", async ({ page }) => {
  await page.goto("/~offline");

  await expect(
    page.getByRole("heading", { name: "Your memories are still close." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open offline memories" }),
  ).toHaveAttribute("href", "/offline-memories");
  await expect(
    page.getByRole("link", { name: "Explore the cached demo" }),
  ).toHaveAttribute("href", "/demo");
});
