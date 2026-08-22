const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

export function focusFirstControl(container: HTMLElement) {
  const firstControl = container.querySelector<HTMLElement>(focusableSelector);
  (firstControl ?? container).focus();
}

export function keepFocusInside(event: KeyboardEvent, container: HTMLElement) {
  if (event.key !== "Tab") {
    return;
  }

  const controls = [...container.querySelectorAll<HTMLElement>(focusableSelector)].filter(
    (control) => !control.hasAttribute("hidden") && control.getClientRects().length > 0,
  );

  if (controls.length === 0) {
    event.preventDefault();
    container.focus();
    return;
  }

  const first = controls[0];
  const last = controls.at(-1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}
