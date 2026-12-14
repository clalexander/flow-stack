import type { NavigationFocusBehavior } from '../core/public';

function findFocusable(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>(
    '[data-navigation-autofocus], button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
  );
}

export interface ApplyNavigationFocusOptions {
  container: HTMLElement | null;
  behavior?: NavigationFocusBehavior;
}

/**
 * Moves focus into `container` and returns the element it focused, or `null`. It never
 * scrolls: an incoming scene may still be moving into place, so the caller scrolls the
 * element into view with `revealNavigationFocus` once it has arrived.
 */
export function applyNavigationFocus(
  options: ApplyNavigationFocusOptions,
): HTMLElement | null {
  const { container, behavior = 'auto' } = options;

  if (!container || behavior === 'preserve') {
    return null;
  }

  const target =
    behavior === 'reset' ? container : (findFocusable(container) ?? container);
  target.focus({ preventScroll: true });
  return target;
}

/**
 * Scrolls `element` into view if it still has focus. `'nearest'` scrolls only as far as needed,
 * and not at all when the element is already in view.
 */
export function revealNavigationFocus(element: HTMLElement | null): void {
  if (
    element &&
    element === element.ownerDocument.activeElement &&
    // jsdom does not implement scrollIntoView.
    typeof element.scrollIntoView === 'function'
  ) {
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

export function restoreNavigationFocus(container: HTMLElement | null): void {
  container?.focus();
}
