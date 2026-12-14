# Advanced Example

This example builds on the basic example and demonstrates a broader set of FlowStack features.

## What it shows

- external controls that navigate the stack from outside the active screen
- route params across multiple screens
- a default transition, chosen in the panel, for every transition that no route or action overrides
- route-level and action-level overrides, each with its own preset
- back buttons that belong to each screen, so they move with its transition
- viewport anchor switching between left and right
- reduced-motion toggling
- route and transition state from hooks, including the transition that last ran

The panel lists the navigation buttons first, then the default transition, duration, anchor, and reduced motion, then the stack state.

## Main routes

- `home`
- `category`
- `article`
- `preferences`

## Transition behavior demonstrated

Each navigation button names its transition level, and the panel's **Last transition** row shows the preset, action, and duration that last ran.

| Level                    | Where                                                                                               | Transition                                                                                             |
| ------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Default (stack resolver) | every transition that no route or action overrides, such as to and from `category`, and pop to root | chosen in the panel, `slide-inline` at first; anchored right, `slide-inline` and `slide-opposite` swap |
| Route level              | pushes to `article`                                                                                 | `fade`                                                                                                 |
| Route level              | pushes to `preferences`                                                                             | `slide-up`                                                                                             |
| Action level             | **Open article with override**                                                                      | `slide-down`, for that push only                                                                       |

A pop takes the route-level transition of the screen it returns to, not the screen that leaves. So that going back reverses the way a screen entered, the stack resolver returns the leaving screen's own route-level preset for a pop, and the backward direction plays it in reverse: preferences slides back down, and an article fades out. An action-level override applies to its one push, so going back from that article fades.

`src/App.tsx` exports `AdvancedExample`, the example without the full-window page, so it can be embedded elsewhere; the [docs](https://clalexander.github.io/flow-stack/examples/advanced/) embed it.

## Run

From the repository root:

```bash
pnpm install
pnpm --filter @flow-stack/example-advanced dev
```

The deployed version is available at <https://clalexander.github.io/flow-stack/advanced/>.
