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
    <div className="demo-screen">
      <p className="demo-title">Home</p>
      <p>Push a details screen onto the stack.</p>
      <button type="button" onClick={() => nav.push('details', { id: '1' })}>
        Open details
      </button>
    </div>
  );
}

function DetailsScreen({ params }: NavigationScreenRenderProps<DetailsParams>) {
  const nav = useNavigationStack();

  return (
    <div className="demo-screen" data-tone="1">
      <p className="demo-title">Details</p>
      <p>ID: {params.id}</p>
      <button type="button" onClick={() => nav.pop()}>
        Back
      </button>
    </div>
  );
}

export function QuickStartDemo() {
  return (
    // The frame gives the viewport a stable size: Flow Stack fills its container.
    <div className="demo-frame">
      <NavigationStackProvider id="main" initialRoute={{ name: 'home' }}>
        <NavigationStackScreen name="home" component={HomeScreen} />
        <NavigationStackScreen name="details" component={DetailsScreen} />
        {/* TODO(#128): drop autoFocus={false} once the viewport stops focusing on first
            render; until then an embedded stack scrolls the page to itself on load. */}
        <NavigationStackViewport autoFocus={false} />
      </NavigationStackProvider>
    </div>
  );
}
