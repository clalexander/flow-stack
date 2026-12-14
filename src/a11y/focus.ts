import type { NavigationFocusBehavior } from '../core/public';

function findFocusable(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>(
    '[data-navigation-autofocus], button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
  );
}

export interface ApplyNavigationFocusOptions {
  container: HTMLElement | null;
  behavior?: NavigationFocusBehavior;
  /** Focus without scrolling to the element, such as while it is still moving into place. */
  preventScroll?: boolean;
}

/** Moves focus into `container` and returns the element it focused, or `null`. */
export function applyNavigationFocus(
  options: ApplyNavigationFocusOptions,
): HTMLElement | null {
  const { container, behavior = 'auto', preventScroll = false } = options;

  if (!container || behavior === 'preserve') {
    return null;
  }

  const target =
    behavior === 'reset' ? container : (findFocusable(container) ?? container);
  target.focus({ preventScroll });
  return target;
}

export function restoreNavigationFocus(container: HTMLElement | null): void {
  container?.focus();
}
