import { createContext, type Context } from 'react';

import type { NavigationStackController } from '../controller/NavigationStackController';
import type { NavigationAnchor, NavigationOrientation } from '../core/public';
import type { NormalizedNavigationRouteRegistry } from '../routes/normalizeRouteRegistry';

/** The anchor and orientation of the viewport that renders a stack. */
export interface NavigationViewportLayout {
  anchor: NavigationAnchor;
  orientation: NavigationOrientation;
}

export interface NavigationStackContextValue {
  controller: NavigationStackController;
  routes: NormalizedNavigationRouteRegistry;
  /**
   * Reports the layout of the viewport that renders this stack, so the provider can resolve
   * transitions with it. Returns a function that withdraws the layout. While no viewport has
   * reported one, transitions resolve with `'auto'` for both.
   */
  registerViewportLayout?: (layout: NavigationViewportLayout) => () => void;
}

export const NavigationStackContext: Context<NavigationStackContextValue | null> =
  createContext<NavigationStackContextValue | null>(null);
