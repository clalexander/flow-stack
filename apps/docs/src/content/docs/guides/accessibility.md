---
title: Accessibility
description: Focus management, screen reader announcements, and reduced motion in Flow Stack.
sidebar:
  order: 5
---

Flow Stack provides focus, announcement, and reduced-motion controls while leaving screen semantics to your application.

## Focus management

The viewport's `autoFocus` (default `true`) focuses the incoming scene after each navigation action. `restoreFocusOnBack` returns focus to the viewport container on pop actions.

:::caution[Known issue]
The viewport also moves focus into the first scene when it mounts, which can scroll the page to the viewport. Until [#128](https://github.com/clalexander/flow-stack/issues/128) is fixed, pass `autoFocus={false}` to a viewport that renders below other page content; the live demos on this site do.
:::

Add `data-navigation-autofocus` to an element inside a screen to make it the preferred focus target.

Set `autoFocus={false}` when the application owns focus restoration. The `focusBehavior` action option is part of the public type contract but is not currently consumed by the viewport runtime.

## Screen reader announcements

The viewport's `ariaLiveMode` controls whether navigation is announced: `off` (default) or `polite`.

Inactive scenes receive `aria-hidden`. Flow Stack does not infer headings, landmarks, labels, or accessible names inside a screen; each screen remains responsible for its own semantic structure.

## Reduced motion

Reduced motion is controlled independently in two places:

- The **provider's** `reducedMotion` prop shapes the transition spec itself (e.g. skipping duration).
- The **viewport's** `reducedMotion` prop drives the `isReducedMotion` value exposed by `useNavigationTransitions`, for consumers that need to react to it directly.

Both accept `system` (default, follows `prefers-reduced-motion`), `always`, or `never`. Pass the same value to both to keep them in sync.

A transition's `reducedMotionPreset` field can specify an alternative spec or preset to use instead of the default zero-duration fallback.
