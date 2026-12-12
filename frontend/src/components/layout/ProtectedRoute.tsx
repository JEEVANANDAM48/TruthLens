import type { ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Info } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, supabaseConfigured } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
        Loading workspace...
      </div>
    );
  }

  if (supabaseConfigured && !user) {
    return <Navigate to="/auth?mode=login" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col">
      {!supabaseConfigured ? (
        <div className="border-b border-[#E5EAF1] bg-[#F1F5F9] px-4 py-1.5 text-xs text-[#64748B]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
              Preview mode: connect Supabase keys in <code>frontend/.env</code> to save scans.
            </span>
            <Link to="/auth?mode=login" className="font-medium text-[#2563EB] hover:underline">
              Auth settings
            </Link>
          </div>
        </div>
      ) : null}
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
