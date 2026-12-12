import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Clock,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../lib/utils';
import { BrandLogo } from '../forensics/BrandLogo';
import { Button } from '../ui/Button';

const NAV_ITEMS = [
  { to: '/app/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/app/analyze', label: 'New Analysis', icon: PlusCircle },
  { to: '/app/history', label: 'History', icon: Clock },
  { to: '/app/threat-intel', label: 'Threat Intelligence', icon: ShieldAlert },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="flex flex-1 bg-[#F8FAFC] text-[#172033]">
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-40 bg-[#172033]/25 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      {/* Light Minimal Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-[#E5EAF1] bg-white transition-transform duration-150 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-[#E5EAF1] px-4">
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <BrandLogo />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-[#64748B] hover:text-[#172033] lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors',
                    isActive
                      ? 'bg-[#F1F5F9] font-medium text-[#172033]'
                      : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        isActive ? 'text-[#2563EB]' : 'text-[#64748B]',
                      )}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[#E5EAF1] p-3">
          {user ? (
            <div className="space-y-2">
              <p className="truncate px-1 text-xs text-[#64748B]">{user.email}</p>
              <Button variant="secondary" size="sm" className="w-full" onClick={handleSignOut}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </Button>
            </div>
          ) : (
            <Link to="/auth?mode=login" className="block">
              <Button variant="secondary" size="sm" className="w-full">
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Sign in
              </Button>
            </Link>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-[#E5EAF1] bg-white px-4 sm:px-6 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E5EAF1] text-[#172033]"
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </button>
          <BrandLogo />
          <Link to="/app/analyze">
            <Button size="sm" variant="primary">
              New
            </Button>
          </Link>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
