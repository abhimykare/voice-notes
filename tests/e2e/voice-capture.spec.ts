import { expect, test } from "@playwright/test";

test.use({
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  },
  permissions: ["microphone"],
});

test("records a voice memory and prepares playable audio", async ({ page }) => {
  test.setTimeout(45_000);
  await page.goto("/demo");
  await page.getByRole("button", { name: "Capture a memory" }).click();
  await page.getByRole("button", { name: "Start recording" }).click();

  await expect(page.getByText("I’m listening")).toBeVisible();
  await page.waitForTimeout(750);
  await page.getByRole("button", { name: "Stop recording" }).click();

  await expect(page.getByText("Your memory is ready to review")).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.locator("audio")).toHaveAttribute("src", /^blob:/);
});
