import { describe, it, expect } from 'vitest';

import type {
  NavigationAnchor,
  NavigationDirection,
  NavigationTransitionSpec,
} from '../../../src/core/public';
import { buildAnimationKeyframes } from '../../../src/transitions/buildAnimationKeyframes';

function transforms(
  spec: NavigationTransitionSpec,
  phase: 'enter' | 'exit',
  direction: NavigationDirection,
  anchor?: NavigationAnchor,
): { from: string; to: string } {
  const css = buildAnimationKeyframes(spec, phase, direction, 0, anchor)?.css;
  const from = /from \{ transform: ([^;]+);/.exec(css ?? '')?.[1];
  const to = /to \{ transform: ([^;]+);/.exec(css ?? '')?.[1];
  if (!from || !to) {
    throw new Error(`No transform in keyframes: ${css}`);
  }
  return { from, to };
}

describe('buildAnimationKeyframes', () => {
  describe('anchor', () => {
    const slideInline: NavigationTransitionSpec = { preset: 'slide-inline' };
    const slideUp: NavigationTransitionSpec = { preset: 'slide-up' };

    it('plays slides as defined when anchored left, the default', () => {
      expect(transforms(slideInline, 'enter', 'forward')).toEqual({
        from: 'translateX(100%)',
        to: 'translateX(0%)',
      });
      expect(transforms(slideInline, 'enter', 'forward', 'left')).toEqual(
        transforms(slideInline, 'enter', 'forward'),
      );
    });

    it('mirrors horizontal movement when anchored right', () => {
      expect(transforms(slideInline, 'enter', 'forward', 'right')).toEqual({
        from: 'translateX(-100%)',
        to: 'translateX(0%)',
      });
      expect(transforms(slideInline, 'exit', 'forward', 'right')).toEqual({
        from: 'translateX(0%)',
        to: 'translateX(100%)',
      });
    });

    it('mirrors the reversed slide when going back, anchored right', () => {
      expect(transforms(slideInline, 'enter', 'backward', 'right')).toEqual({
        from: 'translateX(100%)',
        to: 'translateX(0%)',
      });
      expect(transforms(slideInline, 'exit', 'backward', 'right')).toEqual({
        from: 'translateX(0%)',
        to: 'translateX(-100%)',
      });
    });

    it('mirrors custom translate values', () => {
      const spec: NavigationTransitionSpec = {
        translate: { axis: 'x', from: '40px', to: 0 },
      };
      expect(transforms(spec, 'enter', 'forward', 'right')).toEqual({
        from: 'translateX(-40px)',
        to: 'translateX(0)',
      });
    });

    it('mirrors vertical movement when anchored bottom', () => {
      expect(transforms(slideUp, 'enter', 'forward', 'bottom')).toEqual({
        from: 'translateY(-100%)',
        to: 'translateY(0%)',
      });
    });

    it('mirrors only the anchor axis', () => {
      expect(transforms(slideUp, 'enter', 'forward', 'right')).toEqual(
        transforms(slideUp, 'enter', 'forward'),
      );
      expect(transforms(slideInline, 'enter', 'forward', 'bottom')).toEqual(
        transforms(slideInline, 'enter', 'forward'),
      );
    });

    it('mirrors nothing when anchored top, center, or auto', () => {
      for (const anchor of ['top', 'center', 'auto'] as const) {
        expect(transforms(slideInline, 'enter', 'forward', anchor)).toEqual(
          transforms(slideInline, 'enter', 'forward'),
        );
        expect(transforms(slideUp, 'enter', 'forward', anchor)).toEqual(
          transforms(slideUp, 'enter', 'forward'),
        );
      }
    });

    it('names mirrored keyframes differently', () => {
      const name = (anchor: NavigationAnchor): string | undefined =>
        buildAnimationKeyframes(slideInline, 'enter', 'forward', 0, anchor)
          ?.name;
      expect(name('right')).not.toBe(name('left'));
    });

    it('leaves animations without movement unchanged', () => {
      const fade: NavigationTransitionSpec = { preset: 'fade' };
      expect(
        buildAnimationKeyframes(fade, 'enter', 'forward', 0, 'right'),
      ).toEqual(buildAnimationKeyframes(fade, 'enter', 'forward', 0));
    });
  });
});
