import {
  NavigationStackProvider,
  NavigationStackScreen,
  NavigationStackViewport,
  useNavigationEntry,
  useNavigationStack,
} from 'flow-stack';
import type { NavigationTransitionPresetName } from 'flow-stack';
import { useId, useState } from 'react';

const PRESETS: readonly NavigationTransitionPresetName[] = [
  'slide-inline',
  'slide-opposite',
  'slide-up',
  'slide-down',
  'fade',
  'fade-scale',
  'none',
];

function CardScreen() {
  const nav = useNavigationStack();
  const { index, isRoot } = useNavigationEntry();

  return (
    <div className="demo-screen" data-tone={index % 3}>
      <p className="demo-title">Screen {index + 1}</p>
      <div className="demo-actions">
        <button type="button" onClick={() => nav.push('card')}>
          Push
        </button>
        {!isRoot && (
          <button
            type="button"
            className="demo-secondary"
            onClick={() => nav.pop()}
          >
            Back
          </button>
        )}
      </div>
    </div>
  );
}

export function TransitionsDemo() {
  const presetSelectId = useId();
  const [preset, setPreset] =
    useState<NavigationTransitionPresetName>('slide-inline');

  return (
    <div className="demo-layout">
      <div className="demo-field">
        <label htmlFor={presetSelectId}>Stack transition</label>
        <select
          id={presetSelectId}
          value={preset}
          onChange={(event) => {
            setPreset(PRESETS.find((p) => p === event.target.value) ?? preset);
          }}
        >
          {PRESETS.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div className="demo-frame">
        {/* The provider's transition is the stack-level default: routes and actions can override it. */}
        <NavigationStackProvider
          id="transitions"
          initialRoute={{ name: 'card' }}
          transition={{ preset, duration: 400 }}
        >
          <NavigationStackScreen name="card" component={CardScreen} />
          {/* TODO(#128): drop autoFocus={false} once the viewport stops focusing on first
              render; until then an embedded stack scrolls the page to itself on load. */}
          <NavigationStackViewport autoFocus={false} />
        </NavigationStackProvider>
      </div>
    </div>
  );
}
