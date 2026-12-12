import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Radar,
  ScanSearch,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../lib/utils';
import { BrandLogo } from '../forensics/BrandLogo';
import { Button } from '../ui/Button';

const NAV_ITEMS = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/analyze', label: 'Intelligence Center', icon: ScanSearch },
  { to: '/app/history', label: 'Investigation History', icon: History },
  { to: '/app/threat-intel', label: 'Threat Intelligence', icon: Radar },
  { to: '/app/reports/specimen-demo', label: 'Report Specimen', icon: ShieldAlert },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, supabaseConfigured, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#080F1D] text-[#F5F7FB] lg:flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-400/15 bg-[#0C172B] transition-transform duration-200 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-400/15 px-5">
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <BrandLogo />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:text-white lg:hidden"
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
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[#21C5E8]/15 text-[#21C5E8] border border-[#21C5E8]/30'
                      : 'text-slate-300 hover:bg-white/5 hover:text-[#F5F7FB] border border-transparent',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-400/15 p-4 text-xs">
          <div className="rounded-lg border border-slate-500/20 bg-[#080F1D]/80 p-3">
            <div className="flex items-center gap-2 text-slate-300">
              <Activity className="h-3.5 w-3.5 text-[#21C5E8]" aria-hidden="true" />
              <span className="font-medium">Phase 1 Foundation</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              {supabaseConfigured
                ? user
                  ? `Signed in as ${user.email}`
                  : 'Supabase Auth active. Sign in for persistent scans.'
                : 'Preview workspace mode: configure Supabase env vars to enable persistence.'}
            </p>
          </div>

          <div className="mt-3">
            {user ? (
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={handleSignOut}
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </Button>
            ) : (
              <Link to="/auth?mode=login" className="block">
                <Button variant="primary" size="sm" className="w-full">
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign in / Register
                </Button>
              </Link>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-400/15 bg-[#080F1D]/90 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-500/30 text-slate-200 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="font-mono text-xs uppercase tracking-wider text-slate-400">
              TruthLens Forensic Workspace
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/app/analyze">
              <Button size="sm" variant="primary">
                New Investigation
              </Button>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
