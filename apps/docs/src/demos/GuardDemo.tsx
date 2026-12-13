import {
  NavigationStackProvider,
  NavigationStackViewport,
  useNavigationStack,
} from 'flow-stack';
import type { NavigationRouteRegistry } from 'flow-stack';
import { createContext, useContext, useMemo, useState } from 'react';

interface DraftState {
  hasUnsavedChanges: boolean;
  setHasUnsavedChanges: (value: boolean) => void;
}

const DraftContext = createContext<DraftState | null>(null);

function useDraft(): DraftState {
  const draft = useContext(DraftContext);
  if (!draft) {
    throw new Error('useDraft must be used inside DraftContext.');
  }
  return draft;
}

function NotesScreen() {
  const nav = useNavigationStack();

  return (
    <div className="demo-screen">
      <p className="demo-title">Notes</p>
      <p>Open the editor, make a change, then try to go back.</p>
      <button type="button" onClick={() => nav.push('editor')}>
        Edit note
      </button>
    </div>
  );
}

function EditorScreen() {
  const nav = useNavigationStack();
  const { hasUnsavedChanges, setHasUnsavedChanges } = useDraft();

  return (
    <div className="demo-screen" data-tone="1">
      <p className="demo-title">Editor</p>
      <label className="demo-check">
        <input
          type="checkbox"
          checked={hasUnsavedChanges}
          onChange={(event) => {
            setHasUnsavedChanges(event.target.checked);
          }}
        />
        Unsaved changes
      </label>
      <button type="button" onClick={() => nav.pop()}>
        Back
      </button>
    </div>
  );
}

export function GuardDemo() {
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [notice, setNotice] = useState('');

  // canLeave returns false to block any action that would leave the editor.
  const routes = useMemo<NavigationRouteRegistry>(
    () => [
      { name: 'notes', component: NotesScreen },
      {
        name: 'editor',
        component: EditorScreen,
        canLeave: () => !hasUnsavedChanges,
      },
    ],
    [hasUnsavedChanges],
  );

  const draft = useMemo(
    () => ({ hasUnsavedChanges, setHasUnsavedChanges }),
    [hasUnsavedChanges],
  );

  return (
    <DraftContext.Provider value={draft}>
      <div className="demo-frame">
        <NavigationStackProvider
          id="guards"
          initialRoute={{ name: 'notes' }}
          routes={routes}
          onAction={() => {
            setNotice('');
          }}
          onBlockedAction={({ reason }) => {
            setNotice(`Blocked: ${reason}`);
          }}
        >
          {/* TODO(#128): drop autoFocus={false} once the viewport stops focusing on first
              render; until then an embedded stack scrolls the page to itself on load. */}
          <NavigationStackViewport autoFocus={false} />
        </NavigationStackProvider>
        <p className="demo-notice" role="status">
          {notice}
        </p>
      </div>
    </DraftContext.Provider>
  );
}
