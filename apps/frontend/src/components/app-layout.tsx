import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@agentrelay/ui';
import { Menu } from 'lucide-react';
import { m } from 'motion/react';
import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import logo from '../assets/logo/agentrelay-logo-white.svg';
import type { AppLayoutProps } from '../interfaces/app-layout-props.interface';
import { MainNav } from './main-nav';

const SURFACE = 'bg-sidebar text-sidebar-foreground';

/** The navigation beside the page. Narrow windows get a bar that opens it as a drawer. */
export function AppLayout({ login, onSignedOut }: AppLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const section = pathname.startsWith('/threads/') ? '/' : pathname;
  const nav = { login, section, onSignedOut };

  return (
    <div className="flex h-dvh flex-col overflow-hidden lg:flex-row">
      <aside data-sidebar-surface className={`hidden w-56 shrink-0 flex-col lg:flex ${SURFACE}`}>
        <MainNav id="rail" {...nav} />
      </aside>
      <header
        data-sidebar-surface
        className={`flex shrink-0 items-center gap-2 px-3 pb-3 pt-safe lg:hidden ${SURFACE}`}
      >
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger
            aria-label="Open the navigation"
            className="tap-target rounded-lg p-1.5 transition-colors hover:bg-sidebar-foreground/10"
          >
            <Menu className="size-5" aria-hidden />
          </SheetTrigger>
          <SheetContent
            side="left"
            data-sidebar-surface
            aria-describedby={undefined}
            className={SURFACE}
          >
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <MainNav id="drawer" {...nav} onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Sheet>
        <Link to="/" className="rounded-sm">
          <img src={logo} alt="agentrelay" className="h-auto w-28" />
        </Link>
      </header>
      <m.div
        key={section}
        className="min-h-0 min-w-0 flex-1"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <Outlet />
      </m.div>
    </div>
  );
}
