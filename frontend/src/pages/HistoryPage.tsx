import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { History, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { truthlensApi } from '../lib/api';
import type { ScanCategory, ScanHistoryItem } from '../types/truthlens';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';

export function HistoryPage() {
  const { user, session } = useAuth();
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
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F5F7FB]">
            Investigation History
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Scoped strictly to your authenticated Supabase account via Row Level Security.
          </p>
        </div>
        <Link to="/app/analyze">
          <Button variant="primary" size="sm">
            New Investigation
          </Button>
        </Link>
      </div>

      {/* Filter & Sort Controls */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search investigations by title..."
              aria-label="Search investigations"
              className="w-full rounded-lg border border-slate-500/30 bg-[#080F1D] py-2 pl-9 pr-3 text-sm text-[#F5F7FB] placeholder:text-slate-500 focus:border-[#21C5E8] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | ScanCategory)}
              aria-label="Filter by category"
              className="w-full rounded-lg border border-slate-500/30 bg-[#080F1D] px-3 py-2 text-sm text-[#F5F7FB] focus:border-[#21C5E8] focus:outline-none"
            >
              <option value="all">All categories</option>
              <option value="image">Image</option>
              <option value="video">Video</option>
              <option value="audio">Audio</option>
              <option value="text">Text</option>
              <option value="url">URL</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              aria-label="Sort investigations"
              className="w-full rounded-lg border border-slate-500/30 bg-[#080F1D] px-3 py-2 text-sm text-[#F5F7FB] focus:border-[#21C5E8] focus:outline-none"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title="No saved investigations yet"
          description="Your personal investigation history is empty. Once Phase 2 engines are enabled and you run a scan, records can be searched, inspected, or permanently deleted here."
          action={
            <Link to="/app/analyze">
              <Button variant="secondary" size="sm">
                Go to Intelligence Center
              </Button>
            </Link>
          }
        />
      ) : (
        <Card className="divide-y divide-slate-500/15">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div>
                <Link
                  to={`/app/reports/${item.id}`}
                  className="text-sm font-semibold text-[#F5F7FB] hover:text-[#21C5E8]"
                >
                  {item.title}
                </Link>
                <p className="mt-1 font-mono text-xs text-slate-400">
                  {item.category.toUpperCase()} • {item.status} • {item.created_at}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {confirmDeleteId === item.id ? (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setConfirmDeleteId(null)}
                  >
                    Cancel Delete
                  </Button>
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
          ))}
        </Card>
      )}
    </div>
  );
}
