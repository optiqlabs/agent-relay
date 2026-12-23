import { cn, SPRING } from '@agentrelay/ui';
import { LogOut } from 'lucide-react';
import { m } from 'motion/react';
import { Link } from 'react-router';
import logo from '../assets/logo/agentrelay-logo-white.svg';
import { SECTIONS } from '../constants/sections';
import { useAction } from '../hooks/use-action';
import type { MainNavProps } from '../interfaces/main-nav-props.interface';
import { signOut } from '../services/session.service';

/** The logo, the parts of the app and the account, on black. */
export function MainNav({ id, login, section, onSignedOut, onNavigate }: MainNavProps) {
  const { busy, error, run } = useAction();

  return (
    <>
      <div className="flex h-16 shrink-0 items-center border-b border-sidebar-foreground/15 px-5">
        <Link to="/" onClick={onNavigate} className="rounded-sm">
          <img src={logo} alt="agentrelay" className="h-auto w-32" />
        </Link>
      </div>
      <nav
        aria-label="Main"
        className="scrollbar-none flex-1 space-y-0.5 overflow-y-auto px-3 py-3"
      >
        {SECTIONS.map(({ to, label, Icon }) => {
          const isActive = to === section;
          return (
            <Link
              key={to}
              to={to}
              onClick={onNavigate}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'text-sidebar'
                  : 'text-sidebar-foreground/70 hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground',
              )}
            >
              {isActive && (
                <m.span
                  layoutId={`${id}-section`}
                  aria-hidden
                  className="absolute inset-0 rounded-xl bg-sidebar-foreground"
                  transition={SPRING.panel}
                />
              )}
              <Icon className="relative size-4" aria-hidden />
              <span className="relative">{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="shrink-0 border-t border-sidebar-foreground/15 px-3 py-3 pb-safe">
        {error && (
          <p role="alert" className="mb-2 px-2 text-xs">
            {error}
          </p>
        )}
        <div className="flex items-center gap-2 pl-2">
          <span className="min-w-0 flex-1 truncate text-xs text-sidebar-foreground/70">
            {login}
          </span>
          <button
            type="button"
            disabled={busy}
            aria-label={`Sign out ${login}`}
            title="Sign out"
            onClick={() => void run(async () => signOut().then(onSignedOut))}
            className="tap-target rounded-lg p-2 text-sidebar-foreground/70 transition-colors hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground disabled:opacity-50"
          >
            <LogOut className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </>
  );
}
