import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Clock, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { truthlensApi } from '../lib/api';
import { cn, formatUtcTimestamp, RISK_LEVEL_META } from '../lib/utils';
import type { ScanCategory, ScanHistoryItem } from '../types/truthlens';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';

export function HistoryPage() {
  const { user, session } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ScanCategory>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const historyQuery = useQuery({
    queryKey: ['history-page', user?.id ?? 'anon'],
    queryFn: () => truthlensApi.getHistory(session!.access_token),
    enabled: Boolean(session?.access_token),
    retry: 0,
  });

  const deleteMutation = useMutation({
    mutationFn: (scanId: string) => truthlensApi.deleteHistoryItem(scanId, session!.access_token),
    onSuccess: () => {
      setConfirmDeleteId(null);
      queryClient.invalidateQueries({ queryKey: ['history-page'] });
      queryClient.invalidateQueries({ queryKey: ['scan-history'] });
    },
  });

  const rawItems = (historyQuery.data?.items ?? []) as ScanHistoryItem[];

  const filtered = rawItems
    .filter((item) => {
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
      const matchesSearch =
        !search.trim() || item.title.toLowerCase().includes(search.trim().toLowerCase());
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      const ta = new Date(a.created_at).getTime();
      const tb = new Date(b.created_at).getTime();
      return sortOrder === 'newest' ? tb - ta : ta - tb;
    });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#172033]">History</h1>
          <p className="mt-1 text-sm text-[#64748B]">Your previous checks and trust reports.</p>
        </div>
        <Link to="/app/analyze">
          <Button variant="primary" size="sm">
            New Analysis
          </Button>
        </Link>
      </div>

      <Card className="p-3">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search history..."
              aria-label="Search investigations"
              className="w-full rounded-lg border border-[#E5EAF1] bg-white py-2 pl-9 pr-3 text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | ScanCategory)}
              aria-label="Filter by category"
              className="w-full rounded-lg border border-[#E5EAF1] bg-white px-3 py-2 text-sm text-[#172033] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="all">All types</option>
              <option value="text">Message</option>
              <option value="url">Website / URL</option>
              <option value="image">Image</option>
              <option value="video">Video</option>
              <option value="audio">Audio</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              aria-label="Sort investigations"
              className="w-full rounded-lg border border-[#E5EAF1] bg-white px-3 py-2 text-sm text-[#172033] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No saved history yet"
          description="Completed investigations will appear here once backend Supabase persistence is active."
          action={
            <Link to="/app/analyze">
              <Button variant="secondary" size="sm">
                Start your first analysis
              </Button>
            </Link>
          }
        />
      ) : (
        <Card className="divide-y divide-[#E5EAF1]">
          {filtered.map((item) => {
            const riskMeta = item.risk_level ? RISK_LEVEL_META[item.risk_level] : null;
            return (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/app/reports/${item.id}`}
                    className="block truncate text-sm font-medium text-[#172033] hover:text-[#2563EB]"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {item.category.toUpperCase()} • {item.status} •{' '}
                    {formatUtcTimestamp(item.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {riskMeta ? (
                    <Badge className={cn(riskMeta.badgeClass)}>{riskMeta.label}</Badge>
                  ) : null}

                  {confirmDeleteId === item.id ? (
                    <>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate(item.id)}
                      >
                        Confirm
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
