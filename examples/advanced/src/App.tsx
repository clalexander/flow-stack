import { faArrowLeft, faArrowUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  NavigationStackProvider,
  NavigationStackViewport,
  useNavigationEntry,
  useNavigationStack,
  useNavigationTransitions,
  type NavigationReducedMotionPreference,
  type NavigationRouteRegistry,
  type NavigationScreenRenderProps,
  type NavigationTransitionPresetName,
  type NavigationTransitionResolver,
  type NavigationTransitionRuntimeState,
} from 'flow-stack';
import { useMemo, useState, type ReactNode } from 'react';

// The levels of transition this example demonstrates:
// - Default: the stack resolver applies the preset chosen in the panel, `slide-inline` at first,
//   to every transition that no route or action overrides.
// - Route level: articles fade and preferences slide up.
// - Action level: one button overrides an article's fade with a slide down.

/** Route-level transitions by route name. The stack resolver reuses them for pops. */
const ROUTE_TRANSITIONS: Readonly<
  Partial<Record<string, NavigationTransitionPresetName>>
> = {
  article: 'fade',
  preferences: 'slide-up',
};

/** The action-level override for one push of an article. */
const OVERRIDE_TRANSITION: NavigationTransitionPresetName = 'slide-down';

/** Anchored right, horizontal slides run the other way. */
const MIRRORED_PRESETS: Readonly<
  Partial<
    Record<NavigationTransitionPresetName, NavigationTransitionPresetName>
  >
> = {
  'slide-inline': 'slide-opposite',
  'slide-opposite': 'slide-inline',
};

function toTitleCase(s: string): string {
  return s
    .split(/[-\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * The frame every screen shares. The back buttons are part of the screen, so they move with
 * its transition.
 */
function Screen({
  eyebrow,
  title,
  isRoot,
  index,
  children,
}: {
  eyebrow: string;
  title: string;
  isRoot: boolean;
  index: number;
  children: ReactNode;
}) {
  const navigation = useNavigationStack();

  return (
    <div style={screenStyle}>
      {!isRoot && (
        <button
          type="button"
          style={backButtonStyle}
          onClick={() => navigation.pop()}
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          Back
        </button>
      )}

      {index > 1 && (
        <button
          type="button"
          style={backToRootButtonStyle}
          onClick={() => navigation.popToRoot()}
        >
          <FontAwesomeIcon icon={faArrowUp} />
          Back to root
        </button>
      )}

      <span style={eyebrowStyle}>{eyebrow}</span>
      <h1 style={titleStyle}>{title}</h1>
      {children}
    </div>
  );
}

/** A navigation button that names the transition level it demonstrates. */
function NavigateButton({
  label,
  level,
  onClick,
}: {
  label: string;
  level: string;
  onClick: () => void;
}) {
  return (
    <button type="button" style={buttonStyle} onClick={onClick}>
      {label}
      <span style={buttonLevelStyle}>{level}</span>
    </button>
  );
}

function HomeScreen({ isRoot, index }: NavigationScreenRenderProps) {
  const navigation = useNavigationStack();

  return (
    <Screen
      eyebrow="Home"
      title="Advanced Example"
      isRoot={isRoot}
      index={index}
    >
      <p style={textStyle}>
        Each button uses a different level of transition. The panel names the
        transition that last ran.
      </p>

      <div style={buttonGroupStyle}>
        <NavigateButton
          label="Open category"
          level="Default transition"
          onClick={() => navigation.push('category', { name: 'Guides' })}
        />

        <NavigateButton
          label="Open article with override"
          level={`Action level: ${OVERRIDE_TRANSITION}`}
          onClick={() =>
            navigation.push(
              'article',
              { slug: 'getting-started' },
              { transition: OVERRIDE_TRANSITION },
            )
          }
        />

        <NavigateButton
          label="Open preferences"
          level={`Route level: ${ROUTE_TRANSITIONS.preferences}`}
          onClick={() => navigation.push('preferences')}
        />
      </div>
    </Screen>
  );
}

function CategoryScreen({
  params,
  isRoot,
  index,
}: NavigationScreenRenderProps<{ name?: string }>) {
  const navigation = useNavigationStack();

  return (
    <Screen
      eyebrow="Category"
      title={params.name ?? 'Unknown Category'}
      isRoot={isRoot}
      index={index}
    >
      <p style={textStyle}>
        Categories have no route-level transition, so the default transition
        chosen in the panel moves them in and out.
      </p>

      <div style={buttonGroupStyle}>
        <NavigateButton
          label="Open article"
          level={`Route level: ${ROUTE_TRANSITIONS.article}`}
          onClick={() =>
            navigation.push('article', {
              slug: `${(params.name ?? 'guides').toLowerCase()}-overview`,
            })
          }
        />
      </div>
    </Screen>
  );
}

function ArticleScreen({
  params,
  isRoot,
  index,
}: NavigationScreenRenderProps<{ slug?: string }>) {
  const navigation = useNavigationStack();

  return (
    <Screen
      eyebrow="Article"
      title={toTitleCase(params.slug ?? 'Unknown Article')}
      isRoot={isRoot}
      index={index}
    >
      <p style={textStyle}>
        Articles have a route-level {ROUTE_TRANSITIONS.article} transition. An
        action-level override replaces it for one push. Going back reverses the
        route-level transition.
      </p>

      <div style={buttonGroupStyle}>
        <NavigateButton
          label="Push another article"
          level={`Route level: ${ROUTE_TRANSITIONS.article}`}
          onClick={() =>
            navigation.push('article', { slug: 'related-article' })
          }
        />
      </div>
    </Screen>
  );
}

function PreferencesScreen({ isRoot, index }: NavigationScreenRenderProps) {
  return (
    <Screen
      eyebrow="Preferences"
      title="Settings Panel"
      isRoot={isRoot}
      index={index}
    >
      <p style={textStyle}>
        Preferences has a route-level {ROUTE_TRANSITIONS.preferences}{' '}
        transition. Going back reverses it: the stack resolver returns the same
        preset for the pop, and the backward direction plays it in reverse.
      </p>
    </Screen>
  );
}

const TRANSITION_PRESETS: NavigationTransitionPresetName[] = [
  'slide-inline',
  'slide-opposite',
  'slide-up',
  'slide-down',
  'fade',
  'fade-scale',
  'none',
];

function describeTransition(
  transition: NavigationTransitionRuntimeState | null,
): string {
  if (!transition) {
    return 'none yet';
  }

  const { actionType, spec } = transition;
  return `${spec.preset ?? 'custom'} · ${actionType} · ${spec.duration ?? 0}ms`;
}

function ControlsPanel({
  anchor,
  onAnchorChange,
  reducedMotion,
  onReducedMotionChange,
  duration,
  onDurationChange,
  defaultPreset,
  onDefaultPresetChange,
  lastTransition,
}: {
  anchor: 'left' | 'right';
  onAnchorChange: (value: 'left' | 'right') => void;
  reducedMotion: NavigationReducedMotionPreference;
  onReducedMotionChange: (value: NavigationReducedMotionPreference) => void;
  duration: number;
  onDurationChange: (value: number) => void;
  defaultPreset: NavigationTransitionPresetName;
  onDefaultPresetChange: (value: NavigationTransitionPresetName) => void;
  lastTransition: NavigationTransitionRuntimeState | null;
}) {
  const navigation = useNavigationStack();
  const entry = useNavigationEntry();
  const transition = useNavigationTransitions();

  return (
    <aside style={panelStyle}>
      <div style={panelSectionStyle}>
        <h2 style={panelTitleStyle}>Controls</h2>

        <div style={{ ...buttonGroupStyle, marginTop: 0 }}>
          <button
            type="button"
            style={buttonStyle}
            onClick={() =>
              navigation.push('article', { slug: 'from-controls' })
            }
          >
            Push article
          </button>

          <button
            type="button"
            style={buttonStyle}
            onClick={() => navigation.pop()}
          >
            Pop
          </button>

          <button
            type="button"
            style={buttonStyle}
            onClick={() => navigation.popToRoot()}
          >
            Pop to root
          </button>
        </div>

        <div style={controlGroupStyle}>
          <label style={controlLabelStyle} htmlFor="default-transition-select">
            Default transition
          </label>
          <select
            id="default-transition-select"
            style={selectStyle}
            value={defaultPreset}
            onChange={(e) =>
              onDefaultPresetChange(
                e.target.value as NavigationTransitionPresetName,
              )
            }
          >
            {TRANSITION_PRESETS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div style={controlGroupStyle}>
          <label style={controlLabelStyle} htmlFor="duration-slider">
            Duration
          </label>
          <div style={sliderRowStyle}>
            <input
              id="duration-slider"
              type="range"
              min={50}
              max={2000}
              step={10}
              value={duration}
              onChange={(e) => onDurationChange(Number(e.target.value))}
              style={sliderStyle}
            />
            <span style={sliderValueStyle}>{duration}ms</span>
          </div>
        </div>

        <div style={controlGroupStyle}>
          <label style={controlLabelStyle} htmlFor="anchor-select">
            Anchor
          </label>
          <select
            id="anchor-select"
            style={selectStyle}
            value={anchor}
            onChange={(e) => onAnchorChange(e.target.value as 'left' | 'right')}
          >
            <option value="left">Left</option>
            <option value="right">Right</option>
          </select>
        </div>

        <div style={controlGroupStyle}>
          <label style={controlLabelStyle} htmlFor="reduced-motion-select">
            Reduced motion
          </label>
          <select
            id="reduced-motion-select"
            style={selectStyle}
            value={reducedMotion}
            onChange={(e) =>
              onReducedMotionChange(
                e.target.value as NavigationReducedMotionPreference,
              )
            }
          >
            <option value="system">System</option>
            <option value="always">Always</option>
            <option value="never">Never</option>
          </select>
        </div>
      </div>

      <div style={panelSectionStyle}>
        <h2 style={panelTitleStyle}>State</h2>

        <dl style={definitionListStyle}>
          <div style={definitionRowStyle}>
            <dt style={definitionTermStyle}>Active route</dt>
            <dd style={definitionValueStyle}>{entry.routeName ?? 'none'}</dd>
          </div>

          <div style={definitionRowStyle}>
            <dt style={definitionTermStyle}>Entry key</dt>
            <dd style={definitionValueStyle}>{entry.entryKey ?? 'none'}</dd>
          </div>

          <div style={definitionRowStyle}>
            <dt style={definitionTermStyle}>Index</dt>
            <dd style={definitionValueStyle}>{String(entry.index)}</dd>
          </div>

          <div style={definitionRowStyle}>
            <dt style={definitionTermStyle}>Last transition</dt>
            <dd style={definitionValueStyle}>
              {describeTransition(lastTransition)}
            </dd>
          </div>

          <div style={definitionRowStyle}>
            <dt style={definitionTermStyle}>Transitioning</dt>
            <dd style={definitionValueStyle}>{transition.phase ?? 'idle'}</dd>
          </div>

          <div style={definitionRowStyle}>
            <dt style={definitionTermStyle}>Reduced motion</dt>
            <dd style={definitionValueStyle}>{reducedMotion}</dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}

function ExampleShell({
  anchor,
  reducedMotion,
  duration,
  defaultPreset,
  lastTransition,
  onAnchorChange,
  onReducedMotionChange,
  onDurationChange,
  onDefaultPresetChange,
}: {
  anchor: 'left' | 'right';
  reducedMotion: NavigationReducedMotionPreference;
  duration: number;
  defaultPreset: NavigationTransitionPresetName;
  lastTransition: NavigationTransitionRuntimeState | null;
  onAnchorChange: (value: 'left' | 'right') => void;
  onReducedMotionChange: (value: NavigationReducedMotionPreference) => void;
  onDurationChange: (value: number) => void;
  onDefaultPresetChange: (value: NavigationTransitionPresetName) => void;
}) {
  return (
    <div style={shellStyle}>
      <ControlsPanel
        anchor={anchor}
        onAnchorChange={onAnchorChange}
        reducedMotion={reducedMotion}
        onReducedMotionChange={onReducedMotionChange}
        duration={duration}
        onDurationChange={onDurationChange}
        defaultPreset={defaultPreset}
        onDefaultPresetChange={onDefaultPresetChange}
        lastTransition={lastTransition}
      />

      <div style={frameStyle}>
        <NavigationStackViewport
          anchor={anchor}
          reducedMotion={reducedMotion}
          mountStrategy="active-plus-previous"
          ariaLabel="Advanced navigation example"
        />
      </div>
    </div>
  );
}

const routes: NavigationRouteRegistry = [
  { name: 'home', component: HomeScreen },
  { name: 'category', component: CategoryScreen },
  {
    name: 'article',
    component: ArticleScreen,
    transition: ROUTE_TRANSITIONS.article,
  },
  {
    name: 'preferences',
    component: PreferencesScreen,
    transition: ROUTE_TRANSITIONS.preferences,
  },
];

/** The example on its own, without the page around it. The docs embed this component. */
export function AdvancedExample() {
  const [anchor, setAnchor] = useState<'left' | 'right'>('left');
  const [reducedMotion, setReducedMotion] =
    useState<NavigationReducedMotionPreference>('system');
  const [duration, setDuration] = useState(250);
  const [defaultPreset, setDefaultPreset] =
    useState<NavigationTransitionPresetName>('slide-inline');
  const [lastTransition, setLastTransition] =
    useState<NavigationTransitionRuntimeState | null>(null);

  const transitionResolver = useMemo<NavigationTransitionResolver>(
    () => (context) => {
      // A pop takes the route-level transition of the screen it returns to, and this one is
      // used only when that screen has none. Returning the leaving screen's own route-level
      // preset makes the pop play its entry in reverse.
      const leavingPreset = context.fromEntry
        ? ROUTE_TRANSITIONS[context.fromEntry.routeName]
        : undefined;
      if (context.actionType === 'pop' && leavingPreset) {
        return { preset: leavingPreset, duration };
      }

      // Everything else that no route or action overrides uses the chosen default.
      return {
        preset:
          anchor === 'right'
            ? (MIRRORED_PRESETS[defaultPreset] ?? defaultPreset)
            : defaultPreset,
        duration,
      };
    },
    [anchor, duration, defaultPreset],
  );

  return (
    <NavigationStackProvider
      id="advanced-example"
      initialRoute={{ name: 'home' }}
      routes={routes}
      transition={transitionResolver}
      reducedMotion={reducedMotion}
      onTransitionStart={({ transition }) => setLastTransition(transition)}
    >
      <ExampleShell
        anchor={anchor}
        reducedMotion={reducedMotion}
        duration={duration}
        defaultPreset={defaultPreset}
        lastTransition={lastTransition}
        onAnchorChange={setAnchor}
        onReducedMotionChange={setReducedMotion}
        onDurationChange={setDuration}
        onDefaultPresetChange={setDefaultPreset}
      />
    </NavigationStackProvider>
  );
}

export function App() {
  return (
    <div style={pageStyle}>
      <AdvancedExample />
    </div>
  );
}

const pageStyle: React.CSSProperties = {
  minHeight: '100vh',
  margin: 0,
  display: 'grid',
  placeItems: 'center',
  background: '#f5f5f5',
  padding: 24,
  boxSizing: 'border-box',
};

// The shell sets its own font and colors, so the example looks the same on any page. It wraps
// the panel above the stack when there is no room for both side by side.
const shellStyle: React.CSSProperties = {
  width: 'min(980px, 100%)',
  display: 'flex',
  flexWrap: 'wrap',
  gap: 24,
  alignItems: 'stretch',
  color: '#171717',
  colorScheme: 'light',
  fontFamily:
    'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
};

const panelStyle: React.CSSProperties = {
  flex: '1 1 280px',
  border: '1px solid #d4d4d4',
  borderRadius: 16,
  background: '#ffffff',
  boxShadow: '0 10px 30px rgba(0, 0, 0, 0.08)',
  padding: 16,
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
};

const panelSectionStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
};

const panelTitleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 16,
  lineHeight: 1.2,
};

const frameStyle: React.CSSProperties = {
  flex: '999 1 320px',
  minHeight: 560,
  border: '1px solid #d4d4d4',
  borderRadius: 16,
  overflow: 'hidden',
  background: '#ffffff',
  boxShadow: '0 10px 30px rgba(0, 0, 0, 0.08)',
};

const screenStyle: React.CSSProperties = {
  position: 'relative',
  boxSizing: 'border-box',
  width: '100%',
  height: '100%',
  padding: 24,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  gap: 12,
  background: '#ffffff',
};

const eyebrowStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: '#525252',
};

const titleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 32,
  lineHeight: 1.05,
};

const textStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 16,
  color: '#525252',
  maxWidth: 520,
};

const buttonGroupStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  marginTop: 8,
};

const buttonStyle: React.CSSProperties = {
  appearance: 'none',
  border: 'none',
  borderRadius: 10,
  padding: '12px 16px',
  fontSize: 15,
  cursor: 'pointer',
  background: '#111827',
  color: '#ffffff',
  textAlign: 'left',
};

const buttonLevelStyle: React.CSSProperties = {
  display: 'block',
  marginTop: 2,
  fontSize: 12,
  color: '#d4d4d4',
};

const definitionListStyle: React.CSSProperties = {
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
};

const definitionRowStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '110px 1fr',
  gap: 8,
};

const definitionTermStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 13,
  color: '#737373',
};

const definitionValueStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 13,
  fontFamily:
    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  color: '#111827',
  overflowWrap: 'anywhere',
};

const backButtonStyle: React.CSSProperties = {
  position: 'absolute',
  top: 12,
  left: 12,
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  height: 32,
  borderRadius: 8,
  border: '1.5px solid #e5e5e5',
  background: '#ffffff',
  color: '#111827',
  cursor: 'pointer',
  padding: '0 10px',
  fontSize: 13,
  fontWeight: 500,
  appearance: 'none',
};

const backToRootButtonStyle: React.CSSProperties = {
  position: 'absolute',
  top: 12,
  right: 12,
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  height: 32,
  borderRadius: 8,
  border: '1.5px solid #e5e5e5',
  background: '#ffffff',
  color: '#111827',
  cursor: 'pointer',
  padding: '0 10px',
  fontSize: 13,
  fontWeight: 500,
  appearance: 'none',
};

const controlGroupStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
};

const controlLabelStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  color: '#525252',
  letterSpacing: '0.02em',
};

const selectStyle: React.CSSProperties = {
  border: '1px solid #d4d4d4',
  borderRadius: 8,
  padding: '8px 12px',
  fontSize: 13,
  background: '#ffffff',
  cursor: 'pointer',
  color: '#111827',
  width: '100%',
};

const sliderRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
};

const sliderStyle: React.CSSProperties = {
  flex: 1,
  cursor: 'pointer',
  accentColor: '#111827',
};

const sliderValueStyle: React.CSSProperties = {
  fontSize: 12,
  fontFamily:
    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  color: '#111827',
  minWidth: 42,
  textAlign: 'right',
};
