---
title: Viewport
description: Lay out NavigationStackViewport, control mounting and clipping, and render scenes yourself.
sidebar:
  order: 2
---

`NavigationStackViewport` renders the visible scenes and runs transitions. It is separate from the provider so it can be positioned anywhere in your layout.

## Container sizing

The viewport uses `width: 100%`, `height: 100%`, and `position: relative`. Give its parent an explicit or otherwise resolved height; Flow Stack deliberately does not size the surrounding layout.

```tsx
<div style={{ width: 360, height: 600 }}>
  <NavigationStackViewport />
</div>
```

## Layout and direction

| Prop                    | Purpose                                                                                                                                                                                                                                       |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `anchor`                | The edge the stack is anchored to: `left` (default), `right`, `top`, `bottom`, `center`, or `auto`. Pushed scenes enter from the opposite edge.                                                                                               |
| `orientation`           | The axis of the default slide, used when no action, route, or stack transition applies: `horizontal` (`slide-inline`) or `vertical` (`slide-up`). Inferred from `anchor` when omitted: vertical for `top` and `bottom`, otherwise horizontal. |
| `anchorAnimationPolicy` | Deprecated. It changes no animation, and it will be removed in the next major version.                                                                                                                                                        |

Transitions are defined for a stack anchored left or top. Anchored `right`, the viewport mirrors horizontal movement, so `slide-inline` enters from the left. Anchored `bottom`, it mirrors vertical movement, so `slide-up` enters from the top. Mirroring applies to every transition, presets and custom specs, whatever level they come from, so resolvers don't need to account for the anchor.

```tsx
// A panel docked to the right edge: pushed screens enter from the left.
<NavigationStackViewport anchor="right" />
```

Transition resolvers receive the viewport's `anchor` and `orientation`, and the transition state that `onTransitionStart` and `useNavigationTransitions` report carries them too.

## Mounting and clipping

| Prop               | Purpose                                                                                       |
| ------------------ | --------------------------------------------------------------------------------------------- |
| `mountStrategy`    | Which entries stay mounted: `active-only` (default), `active-plus-previous`, or `keep-alive`. |
| `overflowBehavior` | `clip` (default) or `visible`.                                                                |
| `zIndexStrategy`   | `auto` (default) or `explicit`.                                                               |

## Custom rendering

- `renderScene` replaces the default `NavigationStackScene` renderer. It receives a `NavigationStackSceneRenderContext` (`entry`, `index`, `isActive`, `isRoot`, `phase`, `transitionState`) and must return a `ReactNode`.
- `renderEmpty` renders content when the stack has no entries.

The viewport still owns the outer container and scene lifecycle. A custom renderer owns only the content returned for each scene context.

## Focus and announcements

`autoFocus` defaults to `true`. Set `restoreFocusOnBack` to return focus to the viewport container after pop actions, provide `ariaLabel` to name the navigation region, and choose `ariaLiveMode="polite"` when destination changes should be announced.

See [Accessibility](/flow-stack/guides/accessibility/) before changing these defaults.

## Multiple stacks

Pass `stackId` to target a specific `NavigationStackProvider` when more than one is mounted.
