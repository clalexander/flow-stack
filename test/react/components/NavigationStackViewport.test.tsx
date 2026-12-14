import { render, screen, act } from '@testing-library/react';
import { StrictMode, type ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { NavigationStackProvider } from '../../../src/components/NavigationStackProvider';
import { NavigationStackViewport } from '../../../src/components/NavigationStackViewport';
import type {
  NavigationAnchor,
  NavigationOrientation,
  NavigationStackState,
  NavigationTransitionLifecycleContext,
  NavigationTransitionPresetName,
  NavigationTransitionResolver,
} from '../../../src/core/public';
import { useNavigationStack } from '../../../src/hooks/useNavigationStack';
import { simpleRegistry } from '../../fixtures/routes';

function Stack({
  initialRoute = 'Home',
  mountStrategy = 'active-only' as const,
  ariaLabel,
}: {
  initialRoute?: string;
  mountStrategy?: 'active-only' | 'active-plus-previous' | 'keep-alive';
  ariaLabel?: string;
}): ReactNode {
  return (
    <NavigationStackProvider
      id="test"
      routes={simpleRegistry}
      initialRoute={{ name: initialRoute }}
    >
      <NavigationStackViewport
        mountStrategy={mountStrategy}
        ariaLabel={ariaLabel}
        renderScene={({ entry, isActive }) => (
          <div
            data-testid={`scene-${entry.routeName}`}
            data-active={String(isActive)}
          />
        )}
      />
    </NavigationStackProvider>
  );
}

function StackWithActions({
  mountStrategy = 'keep-alive' as const,
}: {
  mountStrategy?: 'active-only' | 'active-plus-previous' | 'keep-alive';
}): ReactNode {
  return (
    <NavigationStackProvider
      id="test"
      routes={simpleRegistry}
      initialRoute={{ name: 'Home' }}
    >
      <NavigationStackViewport
        mountStrategy={mountStrategy}
        renderScene={({ entry, isActive }) => (
          <div
            data-testid={`scene-${entry.routeName}`}
            data-active={String(isActive)}
          />
        )}
      />
      <ActionButtons />
    </NavigationStackProvider>
  );
}

function ActionButtons(): ReactNode {
  const c = useNavigationStack();
  return (
    <>
      <button data-testid="push-detail" onClick={() => c.push('Detail')} />
      <button data-testid="pop" onClick={() => c.pop()} />
    </>
  );
}

function ThreeScreenStack(): ReactNode {
  return (
    <NavigationStackProvider
      id="test"
      routes={simpleRegistry}
      initialRoute={{ name: 'Home' }}
    >
      <NavigationStackViewport
        mountStrategy="active-plus-previous"
        renderScene={({ entry, isActive }) => (
          <div
            data-testid={`scene-${entry.routeName}`}
            data-active={String(isActive)}
          />
        )}
      />
      <ThreeScreenActions />
    </NavigationStackProvider>
  );
}

function ThreeScreenActions(): ReactNode {
  const c = useNavigationStack();
  return (
    <>
      <button data-testid="push-detail" onClick={() => c.push('Detail')} />
      <button data-testid="push-settings" onClick={() => c.push('Settings')} />
      <button data-testid="pop" onClick={() => c.pop()} />
    </>
  );
}

function FocusStack({
  autoFocus,
  transition,
}: {
  autoFocus?: boolean;
  transition?: NavigationTransitionPresetName;
}): ReactNode {
  return (
    <NavigationStackProvider
      id="test"
      routes={simpleRegistry}
      initialRoute={{ name: 'Home' }}
      transition={transition}
    >
      <ActionButtons />
      <NavigationStackViewport
        autoFocus={autoFocus}
        renderScene={({ entry }) => (
          <button data-testid={`focus-${entry.routeName}`}>
            {entry.routeName}
          </button>
        )}
      />
    </NavigationStackProvider>
  );
}

function AnchorStack({
  anchor,
  orientation,
  transition,
  onTransitionStart,
  withViewport = true,
}: {
  anchor?: NavigationAnchor;
  orientation?: NavigationOrientation;
  transition?: NavigationTransitionPresetName | NavigationTransitionResolver;
  onTransitionStart?: (context: NavigationTransitionLifecycleContext) => void;
  withViewport?: boolean;
}): ReactNode {
  return (
    <NavigationStackProvider
      id="test"
      routes={simpleRegistry}
      initialRoute={{ name: 'Home' }}
      transition={transition}
      onTransitionStart={onTransitionStart}
    >
      <ActionButtons />
      {withViewport && (
        <NavigationStackViewport anchor={anchor} orientation={orientation} />
      )}
    </NavigationStackProvider>
  );
}

/** The from and to transforms of the injected keyframes for a scene phase. */
function sceneTransforms(phase: 'enter' | 'exit'): {
  from: string | undefined;
  to: string | undefined;
} {
  const css = document.querySelector('style')?.textContent ?? '';
  const block = css
    .split(/\n\}/)
    .find((b) => b.includes(`@keyframes fs-kf-${phase}-`));
  return {
    from: /from \{ transform: ([^;]+);/.exec(block ?? '')?.[1],
    to: /to \{ transform: ([^;]+);/.exec(block ?? '')?.[1],
  };
}

describe('NavigationStackViewport', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('initial render', () => {
    it('renders the initial scene', () => {
      render(<Stack />);
      expect(screen.getByTestId('scene-Home')).toBeTruthy();
    });

    it('marks the initial scene as active', () => {
      render(<Stack />);
      expect(screen.getByTestId('scene-Home').dataset.active).toBe('true');
    });

    it('does not render other scenes with active-only strategy', () => {
      render(<Stack mountStrategy="active-only" />);
      expect(() => screen.getByTestId('scene-Detail')).toThrow();
    });
  });

  describe('mount strategies', () => {
    it('keep-alive renders all entered scenes', async () => {
      render(<StackWithActions mountStrategy="keep-alive" />);

      await act(async () => {
        screen.getByTestId('push-detail').click();
      });

      expect(screen.getByTestId('scene-Home')).toBeTruthy();
      expect(screen.getByTestId('scene-Detail')).toBeTruthy();
    });

    it('active-only renders only the current scene', async () => {
      render(<StackWithActions mountStrategy="active-only" />);

      await act(async () => {
        screen.getByTestId('push-detail').click();
      });

      await act(async () => {
        vi.advanceTimersByTime(2000);
      });

      // after transition finalized Detail is active, Home should be unmounted
      expect(() => screen.getByTestId('scene-Home')).toThrow();
      expect(screen.getByTestId('scene-Detail')).toBeTruthy();
    });

    it('active-plus-previous does not mount ghost scene during back transition', async () => {
      render(<ThreeScreenStack />);

      // Build up a 3-entry stack: Home → Detail → Settings
      await act(async () => {
        screen.getByTestId('push-detail').click();
      });
      await act(async () => {
        vi.advanceTimersByTime(2000);
      });
      await act(async () => {
        screen.getByTestId('push-settings').click();
      });
      await act(async () => {
        vi.advanceTimersByTime(2000);
      });

      // Pop back to Detail — transition starts but timers haven't fired yet
      await act(async () => {
        screen.getByTestId('pop').click();
      });

      // Mid-transition: Home must not be mounted (it is not a transition participant)
      expect(() => screen.getByTestId('scene-Home')).toThrow();

      // Complete the transition
      await act(async () => {
        vi.advanceTimersByTime(2000);
      });

      // Post-transition: Detail active, Home mounted as previous, Settings unmounted
      expect(screen.getByTestId('scene-Detail').dataset.active).toBe('true');
      expect(screen.getByTestId('scene-Home')).toBeTruthy();
      expect(() => screen.getByTestId('scene-Settings')).toThrow();
    });
  });

  describe('aria attributes', () => {
    it('applies aria-label to the viewport container', () => {
      render(<Stack ariaLabel="Main navigation" />);
      const container = screen
        .getByTestId('scene-Home')
        .closest('[aria-label]');
      expect(container?.getAttribute('aria-label')).toBe('Main navigation');
    });
  });

  describe('focus', () => {
    it('leaves focus where it is when the viewport first mounts', () => {
      render(<FocusStack />);
      expect(document.activeElement).toBe(document.body);
    });

    it('leaves focus where it is on mount under StrictMode', () => {
      render(
        <StrictMode>
          <FocusStack />
        </StrictMode>,
      );
      expect(document.activeElement).toBe(document.body);
    });

    it('focuses the incoming scene after a push, not the outgoing one', async () => {
      render(<FocusStack />);

      await act(async () => {
        screen.getByTestId('push-detail').click();
      });

      // Both scenes are mounted while the transition runs.
      expect(screen.getByTestId('focus-Home')).toBeTruthy();
      expect(document.activeElement).toBe(screen.getByTestId('focus-Detail'));
    });

    it('focuses the incoming scene after a pop', async () => {
      render(<FocusStack />);

      await act(async () => {
        screen.getByTestId('push-detail').click();
      });
      await act(async () => {
        vi.advanceTimersByTime(2000);
      });
      await act(async () => {
        screen.getByTestId('pop').click();
      });

      expect(document.activeElement).toBe(screen.getByTestId('focus-Home'));
    });

    it('does not move focus after an action when autoFocus is false', async () => {
      render(<FocusStack autoFocus={false} />);

      await act(async () => {
        screen.getByTestId('push-detail').click();
      });

      expect(document.activeElement).toBe(document.body);
    });

    describe('while a transition runs', () => {
      // jsdom does not implement scrollIntoView.
      const scrollIntoView = vi.fn();

      beforeEach(() => {
        HTMLElement.prototype.scrollIntoView = scrollIntoView;
      });

      afterEach(() => {
        scrollIntoView.mockReset();
        delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
      });

      it('focuses without scrolling, then scrolls the element into view once it ends', async () => {
        const focus = vi.spyOn(HTMLElement.prototype, 'focus');
        render(<FocusStack />);

        await act(async () => {
          screen.getByTestId('push-detail').click();
        });

        const detail = screen.getByTestId('focus-Detail');
        expect(document.activeElement).toBe(detail);
        expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
        expect(scrollIntoView).not.toHaveBeenCalled();

        await act(async () => {
          vi.advanceTimersByTime(2000);
        });

        expect(scrollIntoView).toHaveBeenCalledOnce();
        expect(scrollIntoView).toHaveBeenCalledWith({
          block: 'nearest',
          inline: 'nearest',
        });
        expect(scrollIntoView.mock.contexts[0]).toBe(detail);
        focus.mockRestore();
      });

      it('does not scroll when focus moved on before the transition ended', async () => {
        render(<FocusStack />);

        await act(async () => {
          screen.getByTestId('push-detail').click();
        });
        screen.getByTestId('pop').focus();
        await act(async () => {
          vi.advanceTimersByTime(2000);
        });

        expect(scrollIntoView).not.toHaveBeenCalled();
      });

      it('scrolls the element into view at once when the action does not animate', async () => {
        const focus = vi.spyOn(HTMLElement.prototype, 'focus');
        render(<FocusStack transition="none" />);

        await act(async () => {
          screen.getByTestId('push-detail').click();
        });

        const detail = screen.getByTestId('focus-Detail');
        expect(document.activeElement).toBe(detail);
        expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
        expect(scrollIntoView).toHaveBeenCalledOnce();
        expect(scrollIntoView.mock.contexts[0]).toBe(detail);
        focus.mockRestore();
      });
    });
  });

  describe('controlled state', () => {
    it('renders entries from an externally supplied state with keep-alive', () => {
      const externalState: NavigationStackState = {
        entries: [
          {
            key: 'k1',
            routeName: 'Home',
            params: {},
            createdAt: 0,
            state: 'inactive' as const,
          },
          {
            key: 'k2',
            routeName: 'Detail',
            params: {},
            createdAt: 1,
            state: 'active' as const,
          },
        ],
        activeIndex: 1,
        isTransitioning: false,
        lastAction: null,
        transition: null,
      };

      render(
        <NavigationStackProvider
          id="ctrl"
          routes={simpleRegistry}
          state={externalState}
          onStateChange={() => {}}
        >
          <NavigationStackViewport
            mountStrategy="keep-alive"
            renderScene={({ entry, isActive }) => (
              <div
                data-testid={`scene-${entry.routeName}`}
                data-active={String(isActive)}
              />
            )}
          />
        </NavigationStackProvider>,
      );

      expect(screen.getByTestId('scene-Home').dataset.active).toBe('false');
      expect(screen.getByTestId('scene-Detail').dataset.active).toBe('true');
    });
  });

  describe('anchor and orientation', () => {
    async function push(): Promise<void> {
      await act(async () => {
        screen.getByTestId('push-detail').click();
      });
    }

    it('plays slides as defined when anchored left, the default', async () => {
      render(<AnchorStack />);
      await push();
      expect(sceneTransforms('enter').from).toBe('translateX(100%)');
    });

    it('mirrors horizontal slides when anchored right', async () => {
      render(<AnchorStack anchor="right" />);
      await push();
      expect(sceneTransforms('enter').from).toBe('translateX(-100%)');
      expect(sceneTransforms('exit').to).toBe('translateX(100%)');
    });

    it('mirrors the way back when anchored right', async () => {
      render(<AnchorStack anchor="right" />);
      await push();
      act(() => {
        vi.advanceTimersByTime(300);
      });
      await act(async () => {
        screen.getByTestId('pop').click();
      });
      expect(sceneTransforms('enter').from).toBe('translateX(100%)');
      expect(sceneTransforms('exit').to).toBe('translateX(-100%)');
    });

    it('mirrors every level, including a stack-level preset', async () => {
      render(<AnchorStack anchor="right" transition="slide-opposite" />);
      await push();
      expect(sceneTransforms('enter').from).toBe('translateX(100%)');
    });

    it('makes the default slide vertical when anchored top', async () => {
      render(<AnchorStack anchor="top" />);
      await push();
      expect(sceneTransforms('enter').from).toBe('translateY(100%)');
    });

    it('mirrors vertical slides when anchored bottom', async () => {
      render(<AnchorStack anchor="bottom" />);
      await push();
      expect(sceneTransforms('enter').from).toBe('translateY(-100%)');
    });

    it('lets orientation override the axis the anchor infers', async () => {
      render(<AnchorStack anchor="top" orientation="horizontal" />);
      await push();
      expect(sceneTransforms('enter').from).toBe('translateX(100%)');
    });

    it("gives resolvers and the transition state the viewport's anchor and orientation", async () => {
      const resolver = vi.fn<NavigationTransitionResolver>(() => undefined);
      const onTransitionStart =
        vi.fn<(context: NavigationTransitionLifecycleContext) => void>();
      render(
        <AnchorStack
          anchor="right"
          transition={resolver}
          onTransitionStart={onTransitionStart}
        />,
      );
      await push();
      expect(resolver).toHaveBeenCalledWith(
        expect.objectContaining({ anchor: 'right', orientation: 'horizontal' }),
      );
      expect(onTransitionStart.mock.lastCall?.[0].transition).toMatchObject({
        anchor: 'right',
        orientation: 'horizontal',
      });
    });

    it('uses a changed anchor for the next transition', async () => {
      const resolver = vi.fn<NavigationTransitionResolver>(() => undefined);
      const { rerender } = render(<AnchorStack transition={resolver} />);
      rerender(<AnchorStack anchor="right" transition={resolver} />);
      await push();
      expect(resolver).toHaveBeenLastCalledWith(
        expect.objectContaining({ anchor: 'right' }),
      );
      expect(sceneTransforms('enter').from).toBe('translateX(-100%)');
    });

    it('resolves with auto once the viewport unmounts', async () => {
      const resolver = vi.fn<NavigationTransitionResolver>(() => undefined);
      const { rerender } = render(
        <AnchorStack anchor="right" transition={resolver} />,
      );
      rerender(
        <AnchorStack
          anchor="right"
          transition={resolver}
          withViewport={false}
        />,
      );
      await push();
      expect(resolver).toHaveBeenLastCalledWith(
        expect.objectContaining({ anchor: 'auto', orientation: 'auto' }),
      );
    });
  });
});
