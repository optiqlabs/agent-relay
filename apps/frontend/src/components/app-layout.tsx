import { Bolt } from '@primeicons/react/bolt';
import { History } from '@primeicons/react/history';
import { Inbox } from '@primeicons/react/inbox';
import { Search } from '@primeicons/react/search';
import { Button } from '@primereact/ui/button';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import logo from '../assets/logo/agentrelay-logo-black.svg';
import { useAction } from '../hooks/use-action';
import type { AppLayoutProps } from '../interfaces/app-layout-props.interface';
import { signOut } from '../services/session.service';
import { ErrorNotice } from './error-notice';
import './app-layout.css';

const LINKS = [
  { to: '/', label: 'Inbox', Icon: Inbox },
  { to: '/search', label: 'Search', Icon: Search },
  { to: '/agents', label: 'Agents', Icon: Bolt },
  { to: '/activity', label: 'Activity', Icon: History },
];

export function AppLayout({ login, onSignedOut }: AppLayoutProps) {
  const { busy, error, run } = useAction();
  const inThread = useLocation().pathname.startsWith('/threads/');

  return (
    <div className="layout">
      <header className="layout__bar">
        <Link className="layout__logo" to="/">
          <img src={logo} alt="agentrelay" />
        </Link>
        <nav className="layout__nav" aria-label="Main">
          {LINKS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                isActive || (to === '/' && inThread) ? 'layout__link is-active' : 'layout__link'
              }
            >
              <Icon aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <Button
          className="layout__sign-out"
          size="small"
          variant="text"
          disabled={busy}
          aria-label={`Sign out ${login}`}
          onClick={() => void run(async () => signOut().then(onSignedOut))}
        >
          Sign out
        </Button>
      </header>
      <ErrorNotice message={error} />
      <Outlet />
    </div>
  );
}
