import { File } from '@primeicons/react/file';
import { History } from '@primeicons/react/history';
import { Inbox } from '@primeicons/react/inbox';
import { SignOut } from '@primeicons/react/sign-out';
import { Users } from '@primeicons/react/users';
import { Button } from '@primereact/ui/button';
import { m } from 'motion/react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import logo from '../assets/logo/agentrelay-logo-black.svg';
import { useAction } from '../hooks/use-action';
import type { AppLayoutProps } from '../interfaces/app-layout-props.interface';
import { signOut } from '../services/session.service';
import { ErrorNotice } from './error-notice';
import './app-layout.css';

const LINKS = [
  { to: '/', label: 'Inbox', Icon: Inbox },
  { to: '/files', label: 'Files', Icon: File },
  { to: '/agents', label: 'Agents', Icon: Users },
  { to: '/activity', label: 'Activity', Icon: History },
];

export function AppLayout({ login, onSignedOut }: AppLayoutProps) {
  const { busy, error, run } = useAction();
  const { pathname } = useLocation();
  const section = pathname.startsWith('/threads/') ? '/' : pathname;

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
              className={to === section ? 'layout__link is-active' : 'layout__link'}
            >
              {to === section && <m.span className="layout__marker" layoutId="section" />}
              <Icon aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="layout__account">
          <span className="layout__login">{login}</span>
          <Button
            size="small"
            variant="text"
            severity="secondary"
            iconOnly
            disabled={busy}
            aria-label={`Sign out ${login}`}
            title="Sign out"
            onClick={() => void run(async () => signOut().then(onSignedOut))}
          >
            <SignOut />
          </Button>
        </div>
      </header>
      <div className="layout__content" key={section}>
        <ErrorNotice message={error} />
        <Outlet />
      </div>
    </div>
  );
}
