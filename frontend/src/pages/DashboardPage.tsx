import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, FileSearch, Plus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { truthlensApi } from '../lib/api';
import type { ScanHistoryItem } from '../types/truthlens';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';

export function DashboardPage() {
  const { user, session } = useAuth();

  const healthQuery = useQuery({
    queryKey: ['api-health'],
    queryFn: truthlensApi.getHealth,
    retry: 1,
  });

  const historyQuery = useQuery({
    queryKey: ['scan-history', user?.id ?? 'anon'],
    queryFn: () => truthlensApi.getHistory(session!.access_token),
    enabled: Boolean(session?.access_token),
    retry: 0,
  });

  const scans = (historyQuery.data?.items ?? []) as ScanHistoryItem[];
  const scanCount = historyQuery.data?.count ?? 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#172033]">
            {user?.email ? `Welcome, ${user.email.split('@')[0]}` : 'Overview'}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Your verification activity and recent investigations.
          </p>
        </div>
        <Link to="/app/analyze">
          <Button variant="primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Analysis
          </Button>
        </Link>
      </div>

      {/* Compact Actual Activity Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <span className="text-xs font-medium text-[#64748B]">Total scans</span>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#172033]">{scanCount}</p>
        </Card>

        <Card className="p-4">
          <span className="text-xs font-medium text-[#64748B]">API status</span>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#172033]">
            {healthQuery.isLoading
              ? 'Checking'
              : healthQuery.isError
                ? 'Offline'
                : healthQuery.data?.status.toUpperCase()}
          </p>
        </Card>

        <Card className="p-4">
          <span className="text-xs font-medium text-[#64748B]">Active detection engines</span>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#172033]">
            {healthQuery.data
              ? `${healthQuery.data.engines_active} / ${healthQuery.data.engines_registered}`
              : '0 / 5'}
          </p>
        </Card>
      </div>

      {/* Recent Investigations & History */}
      <Card className="p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#172033]">Recent investigations</h2>
          <div className="flex items-center gap-4 text-xs">
            <Link to="/app/reports/specimen-demo" className="text-[#2563EB] hover:underline">
              Example report
            </Link>
            <Link
              to="/app/history"
              className="inline-flex items-center gap-1 text-[#64748B] hover:text-[#172033]"
            >
              All history
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {scans.length === 0 ? (
          <EmptyState
            icon={FileSearch}
            title="No investigations yet"
            description="Check an image, message, video, audio clip, or link to see your trust report here."
            action={
              <Link to="/app/analyze">
                <Button variant="primary" size="sm">
                  Start your first analysis
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-[#E5EAF1]">
            {scans.slice(0, 5).map((scan) => (
              <div key={scan.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <Link
                    to={`/app/reports/${scan.id}`}
                    className="font-medium text-[#172033] hover:text-[#2563EB]"
                  >
                    {scan.title}
                  </Link>
                  <p className="text-xs text-[#64748B]">
                    {scan.category} • {scan.status}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#64748B]">{scan.created_at}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
