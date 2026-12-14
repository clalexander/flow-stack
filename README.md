<p align="center">
  <a href="https://clalexander.github.io/flow-stack/">
    <img src="https://clalexander.github.io/flow-stack/favicon.svg" width="88" height="88" alt="" />
  </a>
</p>

<h1 align="center">Flow Stack</h1>

<p align="center">
  Container-native navigation for React. Build push and pop flows inside a sidebar, sheet, modal, or panel without handing over the whole page.
</p>

<p align="center">
  <a href="https://clalexander.github.io/flow-stack/"><strong>Documentation</strong></a>
  ·
  <a href="https://clalexander.github.io/flow-stack/getting-started/quick-start/">Quick start</a>
  ·
  <a href="https://clalexander.github.io/flow-stack/examples/">Live examples</a>
  ·
  <a href="https://clalexander.github.io/flow-stack/api/readme/">API reference</a>
  ·
  <a href="https://clalexander.github.io/flow-stack/changelog/">Changelog</a>
</p>

<p align="center">
  <a href="https://github.com/clalexander/flow-stack/actions/workflows/release.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/clalexander/flow-stack/release.yml?branch=main&label=CI" alt="CI status" /></a>
  <a href="https://www.npmjs.com/package/flow-stack"><img src="https://img.shields.io/npm/v/flow-stack" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/flow-stack"><img src="https://img.shields.io/npm/dm/flow-stack" alt="npm downloads" /></a>
  <a href="https://clalexander.github.io/flow-stack/"><img src="https://img.shields.io/badge/docs-online-4f46e5" alt="Documentation" /></a>
  <a href="https://github.com/clalexander/flow-stack/blob/main/LICENSE"><img src="https://img.shields.io/github/license/clalexander/flow-stack" alt="License" /></a>
</p>

## Why Flow Stack

Most React navigation libraries assume they own the URL or the whole viewport. Flow Stack doesn't. A stack fills the container you give it, so it fits a drawer, a sheet, a modal, or any fixed-size region, and you can mount as many independent stacks on one screen as you need. It ships no stylesheet and renders no chrome: layout, sizing, and the outer shell stay yours.

**[Read the documentation](https://clalexander.github.io/flow-stack/)** for guides, live demos you can try in the browser, and the full API reference.

## Features

- **Push, pop, replace, and reset**: the full set of stack actions, each aware of its direction.
- **Typed route params**: params per route, with optional defaults.
- **Route guards**: async `canEnter` and `canLeave` per route. Return or resolve to `false` to block a navigation.
- **Animated transitions**: seven built-in presets (`slide-inline`, `slide-opposite`, `slide-up`, `slide-down`, `fade`, `fade-scale`, and `none`), or your own with `translate`, `opacity`, `scale`, `easing`, `enterCurve`, `exitCurve`, and `stagger`.
- **Layered transition resolution**: action options override the route's transition, which overrides the stack's. Timing and style merge separately, so a stack-level `duration` survives a route-level preset.
- **Anchoring**: anchor the viewport to the `right` or `bottom` of its container, and slides mirror to match.
- **Reduced motion**: follows `prefers-reduced-motion` by default. The provider's `reducedMotion` prop overrides it.
- **Multiple independent stacks**: each `NavigationStackProvider` is isolated and identified by its `id`.
- **Controlled or uncontrolled**: own the state with `state` and `onStateChange`, or let the provider own it.
- **Headless controller**: `createNavigationStackController` runs a stack outside React, for tests or state machines.
- **Accessible**: focus moves to the incoming scene after each navigation, and an opt-in live region (`ariaLiveMode`) announces it.

## Installation

```bash
pnpm add flow-stack
# or
npm install flow-stack
# or
yarn add flow-stack
```

Requires React and React DOM 18 or 19.

## Quick start

```tsx
import {
  NavigationStackProvider,
  NavigationStackScreen,
  NavigationStackViewport,
  useNavigationStack,
} from 'flow-stack';
import type { NavigationParams, NavigationScreenRenderProps } from 'flow-stack';

interface DetailsParams extends NavigationParams {
  id: string;
}

function HomeScreen() {
  const nav = useNavigationStack();

  return (
    <button type="button" onClick={() => nav.push('details', { id: '1' })}>
      Open details
    </button>
  );
}

function DetailsScreen({ params }: NavigationScreenRenderProps<DetailsParams>) {
  const nav = useNavigationStack();

  return (
    <div>
      <p>ID: {params.id}</p>
      <button type="button" onClick={() => nav.pop()}>
        Back
      </button>
    </div>
  );
}

export function App() {
  return (
    // Flow Stack fills its container, so give the container a size.
    <div style={{ width: 360, height: 600 }}>
      <NavigationStackProvider id="main" initialRoute={{ name: 'home' }}>
        <NavigationStackScreen name="home" component={HomeScreen} />
        <NavigationStackScreen name="details" component={DetailsScreen} />
        <NavigationStackViewport />
      </NavigationStackProvider>
    </div>
  );
}
```

Try it live in the [quick start](https://clalexander.github.io/flow-stack/getting-started/quick-start/), then read [Core concepts](https://clalexander.github.io/flow-stack/getting-started/concepts/) for the state and rendering model.

## Documentation

The [Flow Stack docs](https://clalexander.github.io/flow-stack/) cover:

- **[Getting started](https://clalexander.github.io/flow-stack/getting-started/installation/)**: installation, the quick start, and core concepts.
- **[Guides](https://clalexander.github.io/flow-stack/guides/provider/)**: the provider, the viewport, transitions, guards and matchers, and accessibility.
- **[Examples](https://clalexander.github.io/flow-stack/examples/)**: complete apps that run in the page, each with its source.
- **[API reference](https://clalexander.github.io/flow-stack/api/readme/)**: every export, generated from the library source.
- **[Changelog](https://clalexander.github.io/flow-stack/changelog/)**: what changed in each release.

## Examples

Every example runs live in the [docs](https://clalexander.github.io/flow-stack/examples/), with its full source:

- **[Basic](https://clalexander.github.io/flow-stack/examples/basic/)**: a minimal two-screen stack using `push`, `pop`, and the default slide transition.
- **[Advanced](https://clalexander.github.io/flow-stack/examples/advanced/)**: external controls, transition overrides and resolvers, reduced motion, anchoring, and live stack state.
- **[Nested menu](https://clalexander.github.io/flow-stack/examples/nested-menu/)**: a drill-down menu where Back and breadcrumbs return to any parent level.
- **[Onboarding](https://clalexander.github.io/flow-stack/examples/onboarding/)**: a multi-step flow with a progress bar, where answers survive going back and finishing resets the stack.

The basic and advanced examples are also standalone apps, ready to copy: open the [basic](https://clalexander.github.io/flow-stack/basic/) and [advanced](https://clalexander.github.io/flow-stack/advanced/) apps on their own, or see [`examples/`](./examples/) for their source and how to run them locally.

## API at a glance

**Components**

| Name                      | Purpose                                                                         |
| ------------------------- | ------------------------------------------------------------------------------- |
| `NavigationStackProvider` | Stack state, route registry, and transition resolution                          |
| `NavigationStackViewport` | Renders and animates the visible scenes                                         |
| `NavigationStackScreen`   | Declares a named route and its component (child of the provider)                |
| `NavigationStackScene`    | Scene container element; used when implementing a custom `renderScene` callback |

**Hooks**

| Name                       | Returns                                                                              |
| -------------------------- | ------------------------------------------------------------------------------------ |
| `useNavigationStack`       | The controller: `push`, `pop`, `replace`, `reset`, `setParams`, `state`, and more    |
| `useNavigationEntry`       | Active entry snapshot: `entry`, `routeName`, `params`, `entryKey`, `index`, `isRoot` |
| `useNavigationTransitions` | Live transition state: `phase`, `direction`, `progress`, `anchor`, `isReducedMotion` |

**Headless**

| Name                              | Purpose                                     |
| --------------------------------- | ------------------------------------------- |
| `createNavigationStackController` | Framework-independent navigation controller |

See the [API reference](https://clalexander.github.io/flow-stack/api/readme/) for every export, prop, and type.

## Stability

**Actively maintained (1.x).** Flow Stack follows semantic versioning: breaking changes are released as a new major version, not folded into a minor or patch release. See [release operations](./docs/development/release.md) for the exact classification rules.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the workflow, and [`docs/`](./docs/README.md) for contributor and maintainer documentation. Report bugs and request features on [GitHub issues](https://github.com/clalexander/flow-stack/issues/new/choose).

## License

Released under the [MIT License](./LICENSE).
