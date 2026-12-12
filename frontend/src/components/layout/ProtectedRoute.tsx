import type { ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Info } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, supabaseConfigured } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080F1D] text-sm text-slate-300">
        Verifying session...
      </div>
    );
  }

  // When Supabase Auth IS configured, strictly protect workspace routes.
  if (supabaseConfigured && !user) {
    return <Navigate to="/auth?mode=login" replace />;
  }

  return (
    <>
      {!supabaseConfigured ? (
        <div className="border-b border-[#E8A33C]/30 bg-[#E8A33C]/10 px-4 py-2 text-xs text-amber-200">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <Info className="h-3.5 w-3.5 text-[#E8A33C]" aria-hidden="true" />
              Local Workspace Preview: Supabase Auth keys are not configured in{' '}
              <code>frontend/.env</code>, so persistence is disabled.
            </span>
            <Link to="/auth?mode=login" className="font-medium text-[#21C5E8] hover:underline">
              Auth Setup
            </Link>
          </div>
        </div>
      ) : null}
      {children}
    </>
  );
}
