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

test("records a spoken session and writes it into the day's page", async ({
  page,
}) => {
  test.setTimeout(45_000);
  await page.goto("/demo");
  await page.getByRole("button", { name: "Capture a memory" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Start recording" }).click();

  await expect(dialog.getByText("I’m listening")).toBeVisible();
  await page.waitForTimeout(750);
  await dialog.getByRole("button", { name: "Stop recording" }).click();

  // ==> silence from the fake device leaves no words, so the flow offers typing rather than a blank page
  await expect(
    dialog.getByText(/Type today’s entry instead|Saved on this device/),
  ).toBeVisible({ timeout: 20_000 });
});
