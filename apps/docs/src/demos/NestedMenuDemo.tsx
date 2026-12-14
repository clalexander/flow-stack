import {
  NavigationStackProvider,
  NavigationStackScreen,
  NavigationStackViewport,
  useNavigationStack,
} from 'flow-stack';
import type {
  NavigationParams,
  NavigationScreenRenderProps,
  NavigationStackController,
} from 'flow-stack';
import { createContext, useContext, useState } from 'react';

interface MenuItem {
  id: string;
  label: string;
  /** The submenu this item opens. Items without one are commands. */
  items?: readonly MenuItem[];
}

const SETTINGS: MenuItem = {
  id: 'settings',
  label: 'Settings',
  items: [
    {
      id: 'account',
      label: 'Account',
      items: [
        { id: 'profile', label: 'Edit profile' },
        {
          id: 'security',
          label: 'Security',
          items: [
            { id: 'password', label: 'Change password' },
            { id: 'two-factor', label: 'Two-factor authentication' },
          ],
        },
        { id: 'sign-out', label: 'Sign out' },
      ],
    },
    {
      id: 'notifications',
      label: 'Notifications',
      items: [
        { id: 'digest', label: 'Daily digest' },
        { id: 'mentions', label: 'Mentions only' },
        { id: 'mute', label: 'Mute for an hour' },
      ],
    },
    {
      id: 'appearance',
      label: 'Appearance',
      items: [
        {
          id: 'theme',
          label: 'Theme',
          items: [
            { id: 'light', label: 'Light' },
            { id: 'dark', label: 'Dark' },
            { id: 'system', label: 'Match system' },
          ],
        },
        { id: 'compact', label: 'Compact layout' },
      ],
    },
  ],
};

function collectMenus(menu: MenuItem): [string, MenuItem][] {
  return menu.items
    ? [[menu.id, menu], ...menu.items.flatMap(collectMenus)]
    : [];
}

// Every menu by ID, so an entry needs only the ID of the menu it shows.
const MENUS = new Map(collectMenus(SETTINGS));

function getMenu(id: string | undefined): MenuItem {
  const menu = id === undefined ? undefined : MENUS.get(id);
  if (!menu) {
    throw new Error(`Unknown menu: ${String(id)}`);
  }
  return menu;
}

// The stack is the path through the menu. Entries after the active one are still animating
// out after a pop, so the path ends at the active entry.
function menuPath(nav: NavigationStackController): MenuItem[] {
  return nav.entries
    .slice(0, nav.state.activeIndex + 1)
    .map((entry) => getMenu(entry.id));
}

interface MenuParams extends NavigationParams {
  menuId: string;
}

// Tells the demo which command was chosen, so it can show it below the menu.
const ChooseContext = createContext<((path: string) => void) | null>(null);

function MenuScreen({ params }: NavigationScreenRenderProps<MenuParams>) {
  const nav = useNavigationStack();
  const onChoose = useContext(ChooseContext);
  const menu = getMenu(params.menuId);

  function choose(command: MenuItem) {
    const path = [...menuPath(nav).slice(1), command];
    onChoose?.(path.map((item) => item.label).join(' › '));
    // Like a dropdown closing, running a command returns the menu to its top level.
    nav.popToRoot();
  }

  return (
    <div className="demo-screen demo-screen--list">
      <ul className="demo-list">
        {menu.items?.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className="demo-row"
              onClick={() => {
                if (item.items) {
                  nav.push('menu', { menuId: item.id });
                } else {
                  choose(item);
                }
              }}
            >
              {item.label}
              {item.items && (
                <span className="demo-row-hint" aria-hidden="true">
                  ›
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Outside the viewport, so it stays in place while menus slide beneath it.
function MenuHeader() {
  const nav = useNavigationStack();
  const path = menuPath(nav);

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
      <nav aria-label="Menu path">
        <ol className="demo-breadcrumbs">
          {path.map((menu, index) => (
            <li key={menu.id}>
              {index < path.length - 1 ? (
                <button
                  type="button"
                  className="demo-link"
                  onClick={() => nav.popTo({ type: 'id', value: menu.id })}
                >
                  {menu.label}
                </button>
              ) : (
                <span aria-current="location">{menu.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}

export function NestedMenuDemo() {
  const [chosen, setChosen] = useState('');

  return (
    <ChooseContext.Provider value={setChosen}>
      <div className="demo-frame demo-frame--panel">
        <NavigationStackProvider
          id="nested-menu"
          initialRoute={{ name: 'menu', params: { menuId: SETTINGS.id } }}
        >
          {/* getId gives each entry its menu's ID, which the breadcrumbs pop back to. */}
          <NavigationStackScreen
            name="menu"
            component={MenuScreen}
            getId={(params) => params.menuId}
          />
          <MenuHeader />
          <div className="demo-viewport">
            {/* TODO(#128): drop autoFocus={false} once the viewport stops focusing on first
                render; until then an embedded stack scrolls the page to itself on load. */}
            <NavigationStackViewport
              ariaLabel="Settings menu"
              autoFocus={false}
            />
          </div>
        </NavigationStackProvider>
        <p className="demo-status" role="status">
          {chosen && `Chose ${chosen}`}
        </p>
      </div>
    </ChooseContext.Provider>
  );
}
