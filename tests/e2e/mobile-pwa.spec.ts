import { expect, test } from "@playwright/test";

test.skip(({ isMobile }) => !isMobile, "mobile project only");

test("keeps the installed app contract and cover viewport metadata", async ({
  page,
  request,
}) => {
  const manifestResponse = await request.get("/manifest.webmanifest");
  const manifest = await manifestResponse.json();

  expect(manifestResponse.ok()).toBe(true);
  expect(manifest).toEqual(
    expect.objectContaining({
      display: "standalone",
      id: "/",
      scope: "/",
      start_url: "/",
    }),
  );

  await page.goto("/demo");
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    "content",
    /viewport-fit=cover/,
  );
  await expect.poll(() => page.evaluate(() => window.isSecureContext)).toBe(true);
});

test("shows mobile microphone permission recovery without losing typed capture", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const nativeMatchMedia = window.matchMedia.bind(window);

    Object.defineProperty(window, "isSecureContext", {
      configurable: true,
      value: true,
    });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: (query: string) => {
        const result = nativeMatchMedia(query);

        if (query !== "(display-mode: standalone)") {
          return result;
        }

        return new Proxy(result, {
          get(target, property) {
            if (property === "matches") {
              return true;
            }

            const value = Reflect.get(target, property, target);
            return typeof value === "function" ? value.bind(target) : value;
          },
        });
      },
    });
    Object.defineProperty(navigator, "permissions", {
      configurable: true,
      value: {
        query: async () => ({ state: "denied" }),
      },
    });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          throw new DOMException("permission denied", "NotAllowedError");
        },
      },
    });
  });
  await page.goto("/demo");

  await page.getByRole("button", { name: "Capture a memory" }).click();
  await page.getByRole("button", { name: "Start recording" }).click();

  await expect(
    page.getByText(
      "Microphone permission is blocked. Open your phone Settings, allow Microphone for MemoraVoice, then reopen the app. On Android, you can also allow it for this site in Chrome first.",
    ),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await page.getByRole("button", { name: "Type instead" }).click();
  await expect(
    page.getByPlaceholder("Tell your diary about your day…"),
  ).toBeEditable();
});

test("blocks device access before prompting in an insecure context", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "isSecureContext", {
      configurable: true,
      value: false,
    });
    Object.defineProperty(window, "microphoneRequestCount", {
      configurable: true,
      value: 0,
      writable: true,
    });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          const requestWindow = window as unknown as {
            microphoneRequestCount: number;
          };
          requestWindow.microphoneRequestCount += 1;
          return new MediaStream();
        },
      },
    });
  });
  await page.goto("/demo");

  await page.getByRole("button", { name: "Capture a memory" }).click();
  await page.getByRole("button", { name: "Start recording" }).click();

  await expect(
    page.getByText(
      "Microphone permission cannot open from an HTTP or local-network PWA. Remove this shortcut, open MemoraVoice from a valid HTTPS URL, and install it again.",
    ),
  ).toBeVisible({ timeout: 15_000 });
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as unknown as { microphoneRequestCount: number })
            .microphoneRequestCount,
      ),
    )
    .toBe(0);
});

test("checks PWA readiness without opening permission prompts", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "microphoneRequestCount", {
      configurable: true,
      value: 0,
      writable: true,
    });
    Object.defineProperty(window, "locationRequestCount", {
      configurable: true,
      value: 0,
      writable: true,
    });
    Object.defineProperty(navigator, "permissions", {
      configurable: true,
      value: {
        query: async () => ({ state: "prompt" }),
      },
    });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          const requestWindow = window as unknown as {
            microphoneRequestCount: number;
          };
          requestWindow.microphoneRequestCount += 1;
          return new MediaStream();
        },
      },
    });
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: () => {
          const requestWindow = window as unknown as {
            locationRequestCount: number;
          };
          requestWindow.locationRequestCount += 1;
        },
      },
    });
  });
  await page.goto("/demo?view=settings");

  await expect(page.getByRole("heading", { name: "Device access" })).toBeVisible();
  await expect(page.getByText("Ask when used", { exact: true })).toHaveCount(2);
  await expect(page.getByText("Not available yet", { exact: true })).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(() => ({
        location: (window as unknown as { locationRequestCount: number })
          .locationRequestCount,
        microphone: (window as unknown as { microphoneRequestCount: number })
          .microphoneRequestCount,
      })),
    )
    .toEqual({ location: 0, microphone: 0 });
});

test("keeps the bottom bar usable inside a narrow safe viewport", async ({
  page,
}) => {
  await page.setViewportSize({ height: 640, width: 320 });
  await page.goto("/demo");

  const navigation = page.getByRole("navigation", {
    name: "Mobile primary navigation",
  });
  await expect(navigation).toBeVisible();

  const layout = await navigation.evaluate((element) => {
    const rectangle = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const controls = Array.from(element.querySelectorAll("button")).map(
      (button) => {
        const controlRectangle = button.getBoundingClientRect();
        const controlStyle = getComputedStyle(button);
        return {
          clientWidth: button.clientWidth,
          fontSize: controlStyle.fontSize,
          fontWeight: controlStyle.fontWeight,
          height: controlRectangle.height,
          left: controlRectangle.left,
          right: controlRectangle.right,
          scrollWidth: button.scrollWidth,
          width: controlRectangle.width,
        };
      },
    );

    return {
      bottom: rectangle.bottom,
      controls,
      documentWidth: document.documentElement.scrollWidth,
      height: rectangle.height,
      left: rectangle.left,
      paddingBottom: Number.parseFloat(style.paddingBottom),
      paddingTop: Number.parseFloat(style.paddingTop),
      position: style.position,
      right: rectangle.right,
      viewportHeight: window.innerHeight,
      viewportWidth: window.innerWidth,
    };
  });

  expect(layout.position).toBe("fixed");
  expect(layout.left).toBeGreaterThanOrEqual(0);
  expect(layout.right).toBeLessThanOrEqual(layout.viewportWidth);
  expect(layout.bottom).toBeLessThanOrEqual(layout.viewportHeight);
  expect(layout.viewportHeight - layout.bottom).toBeGreaterThanOrEqual(11);
  expect(layout.documentWidth).toBeLessThanOrEqual(layout.viewportWidth);
  expect(layout.height).toBeCloseTo(64, 0);
  expect(layout.paddingBottom).toBe(6);
  expect(layout.paddingBottom).toBe(layout.paddingTop);
  expect(layout.controls).toHaveLength(4);

  for (const [index, control] of layout.controls.entries()) {
    expect(control.fontSize).toBe("10px");
    expect(control.fontWeight).toBe("700");
    expect(control.height).toBeGreaterThanOrEqual(44);
    expect(control.width).toBeGreaterThanOrEqual(44);
    expect(control.scrollWidth).toBeLessThanOrEqual(control.clientWidth);
    if (index > 0) {
      expect(control.left).toBeGreaterThanOrEqual(
        layout.controls[index - 1]!.right - 0.5,
      );
    }
  }

  await navigation.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();

  await page.setViewportSize({ height: 844, width: 320 });
  const cdpSession = await page.context().newCDPSession(page);
  await cdpSession.send("Emulation.setSafeAreaInsetsOverride", {
    insets: {
      bottom: 34,
      left: 0,
      right: 0,
      top: 47,
    },
  });

  await expect
    .poll(async () => {
      const box = await navigation.boundingBox();
      const viewportHeight = await page.evaluate(() => window.innerHeight);
      return box ? viewportHeight - box.y - box.height : 0;
    })
    .toBeCloseTo(34, 0);

  await navigation
    .getByRole("button", { name: "Record a new diary entry" })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Record a diary entry",
  });
  await expect(dialog).toBeVisible();

  const safeAreaLayout = await dialog.evaluate((dialogElement) => {
    const overlay = dialogElement.parentElement;
    const card = dialogElement.firstElementChild;

    if (!(overlay instanceof HTMLElement) || !(card instanceof HTMLElement)) {
      throw new Error("voice dialog layout is incomplete");
    }

    const overlayStyle = getComputedStyle(overlay);
    const cardRectangle = card.getBoundingClientRect();

    return {
      availableHeight:
        window.innerHeight -
        Number.parseFloat(overlayStyle.paddingTop) -
        Number.parseFloat(overlayStyle.paddingBottom),
      cardBottom: cardRectangle.bottom,
      cardHeight: cardRectangle.height,
      cardTop: cardRectangle.top,
      paddingBottom: Number.parseFloat(overlayStyle.paddingBottom),
      paddingTop: Number.parseFloat(overlayStyle.paddingTop),
      viewportHeight: window.innerHeight,
    };
  });

  expect(safeAreaLayout.paddingTop).toBeCloseTo(47, 0);
  expect(safeAreaLayout.paddingBottom).toBeCloseTo(34, 0);
  expect(safeAreaLayout.cardTop).toBeGreaterThanOrEqual(
    safeAreaLayout.paddingTop - 0.5,
  );
  expect(safeAreaLayout.cardBottom).toBeLessThanOrEqual(
    safeAreaLayout.viewportHeight - safeAreaLayout.paddingBottom + 0.5,
  );
  expect(safeAreaLayout.cardHeight).toBeLessThanOrEqual(
    safeAreaLayout.availableHeight,
  );
});
