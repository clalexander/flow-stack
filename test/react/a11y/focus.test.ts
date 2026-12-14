import { describe, it, expect, vi } from 'vitest';

import {
  applyNavigationFocus,
  restoreNavigationFocus,
  revealNavigationFocus,
} from '../../../src/a11y/focus';

function makeEl(tag = 'div'): HTMLElement {
  return document.createElement(tag);
}

describe('applyNavigationFocus', () => {
  it('does nothing when container is null', () => {
    expect(() => applyNavigationFocus({ container: null })).not.toThrow();
  });

  it('does nothing when behavior is "preserve"', () => {
    const el = makeEl();
    document.body.appendChild(el);
    const focusSpy = vi.spyOn(el, 'focus');
    applyNavigationFocus({ container: el, behavior: 'preserve' });
    expect(focusSpy).not.toHaveBeenCalled();
    document.body.removeChild(el);
  });

  it('focuses container directly when behavior is "reset"', () => {
    const el = makeEl();
    document.body.appendChild(el);
    const focusSpy = vi.spyOn(el, 'focus');
    applyNavigationFocus({ container: el, behavior: 'reset' });
    expect(focusSpy).toHaveBeenCalled();
    document.body.removeChild(el);
  });

  it('focuses the first focusable child in "auto" mode', () => {
    const container = makeEl();
    const btn = document.createElement('button');
    container.appendChild(btn);
    document.body.appendChild(container);
    const btnSpy = vi.spyOn(btn, 'focus');
    applyNavigationFocus({ container, behavior: 'auto' });
    expect(btnSpy).toHaveBeenCalled();
    document.body.removeChild(container);
  });

  it('focuses container itself when no focusable child in "auto" mode', () => {
    const container = makeEl();
    document.body.appendChild(container);
    const containerSpy = vi.spyOn(container, 'focus');
    applyNavigationFocus({ container, behavior: 'auto' });
    expect(containerSpy).toHaveBeenCalled();
    document.body.removeChild(container);
  });

  it('returns the element it focused', () => {
    const container = makeEl();
    const btn = document.createElement('button');
    container.appendChild(btn);
    document.body.appendChild(container);
    expect(applyNavigationFocus({ container })).toBe(btn);
    expect(applyNavigationFocus({ container, behavior: 'preserve' })).toBe(
      null,
    );
    document.body.removeChild(container);
  });

  it('focuses without scrolling', () => {
    const container = makeEl();
    document.body.appendChild(container);
    const containerSpy = vi.spyOn(container, 'focus');
    applyNavigationFocus({ container });
    expect(containerSpy).toHaveBeenCalledWith({ preventScroll: true });
    document.body.removeChild(container);
  });

  it('defaults to "auto" behavior', () => {
    const container = makeEl();
    document.body.appendChild(container);
    const containerSpy = vi.spyOn(container, 'focus');
    applyNavigationFocus({ container });
    expect(containerSpy).toHaveBeenCalled();
    document.body.removeChild(container);
  });
});

describe('revealNavigationFocus', () => {
  function makeFocusedButton(): HTMLButtonElement {
    const btn = document.createElement('button');
    document.body.appendChild(btn);
    btn.focus();
    return btn;
  }

  it('scrolls the focused element into view only as far as needed', () => {
    const btn = makeFocusedButton();
    const scrollIntoView = vi.fn();
    btn.scrollIntoView = scrollIntoView;
    revealNavigationFocus(btn);
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: 'nearest',
      inline: 'nearest',
    });
    document.body.removeChild(btn);
  });

  it('does not scroll an element that no longer has focus', () => {
    const btn = makeFocusedButton();
    const scrollIntoView = vi.fn();
    btn.scrollIntoView = scrollIntoView;
    btn.blur();
    revealNavigationFocus(btn);
    expect(scrollIntoView).not.toHaveBeenCalled();
    document.body.removeChild(btn);
  });

  it('does nothing without an element or without scrollIntoView', () => {
    expect(() => revealNavigationFocus(null)).not.toThrow();
    const btn = makeFocusedButton();
    expect(() => revealNavigationFocus(btn)).not.toThrow();
    document.body.removeChild(btn);
  });
});

describe('restoreNavigationFocus', () => {
  it('does nothing when container is null', () => {
    expect(() => restoreNavigationFocus(null)).not.toThrow();
  });

  it('calls focus on the container when it is provided', () => {
    const el = makeEl();
    document.body.appendChild(el);
    const focusSpy = vi.spyOn(el, 'focus');
    restoreNavigationFocus(el);
    expect(focusSpy).toHaveBeenCalled();
    document.body.removeChild(el);
  });
});
