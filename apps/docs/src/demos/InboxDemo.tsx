import {
  NavigationStackProvider,
  NavigationStackScreen,
  NavigationStackViewport,
  useNavigationEntry,
  useNavigationStack,
} from 'flow-stack';
import type { NavigationParams, NavigationScreenRenderProps } from 'flow-stack';

interface MessageParams extends NavigationParams {
  subject: string;
}

const MESSAGES = ['Release notes', 'Design review', 'Weekly sync'];

function InboxScreen() {
  const nav = useNavigationStack();

  return (
    <div className="demo-screen">
      <p className="demo-title">Inbox</p>
      <ul className="demo-list">
        {MESSAGES.map((subject) => (
          <li key={subject}>
            <button
              type="button"
              className="demo-row"
              onClick={() => nav.push('message', { subject })}
            >
              {subject}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MessageScreen({ params }: NavigationScreenRenderProps<MessageParams>) {
  const nav = useNavigationStack();

  return (
    <div className="demo-screen" data-tone="1">
      <p className="demo-title">{params.subject}</p>
      <p>Each message is a new entry on the stack.</p>
      <button
        type="button"
        onClick={() => nav.push('reply', { subject: params.subject })}
      >
        Reply
      </button>
    </div>
  );
}

function ReplyScreen({ params }: NavigationScreenRenderProps<MessageParams>) {
  const nav = useNavigationStack();

  return (
    <div className="demo-screen" data-tone="2">
      <p className="demo-title">Re: {params.subject}</p>
      <p>Pop to root returns straight to the inbox.</p>
      <button type="button" onClick={() => nav.popToRoot()}>
        Send
      </button>
    </div>
  );
}

// Lives outside the viewport but inside the provider, so it reads and drives the same stack.
function Toolbar() {
  const nav = useNavigationStack();
  const { routeName } = useNavigationEntry();

  return (
    <div className="demo-toolbar">
      <button
        type="button"
        className="demo-secondary"
        disabled={!nav.canGoBack}
        onClick={() => nav.pop()}
      >
        Back
      </button>
      <span>
        {routeName} · depth {nav.depth}
      </span>
    </div>
  );
}

export function InboxDemo() {
  return (
    <div className="demo-frame demo-frame--panel">
      <NavigationStackProvider id="inbox" initialRoute={{ name: 'inbox' }}>
        <NavigationStackScreen name="inbox" component={InboxScreen} />
        <NavigationStackScreen name="message" component={MessageScreen} />
        <NavigationStackScreen name="reply" component={ReplyScreen} />
        <Toolbar />
        <div className="demo-viewport">
          {/* TODO(#128): drop autoFocus={false} once the viewport stops focusing on first
              render; until then an embedded stack scrolls the page to itself on load. */}
          <NavigationStackViewport autoFocus={false} />
        </div>
      </NavigationStackProvider>
    </div>
  );
}
