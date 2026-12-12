import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { truthlensApi } from '../lib/api';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export function SettingsPage() {
  const { user, session, supabaseConfigured } = useAuth();
  const [retentionDays, setRetentionDays] = useState<number>(90);
  const [notifyHighRisk, setNotifyHighRisk] = useState(true);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [confirmDeletion, setConfirmDeletion] = useState(false);

  const profileQuery = useQuery({
    queryKey: ['user-profile', user?.id ?? 'anon'],
    queryFn: () => truthlensApi.getProfile(session!.access_token),
    enabled: Boolean(session?.access_token),
    retry: 0,
  });

  useEffect(() => {
    if (profileQuery.data) {
      setRetentionDays(profileQuery.data.retention_days ?? 90);
      setNotifyHighRisk(Boolean(profileQuery.data.notify_high_risk));
    }
  }, [profileQuery.data]);

  const handleSave = async () => {
    setSavedNotice(null);
    setErrorNotice(null);

    if (!session?.access_token) {
      setSavedNotice(`Local preview updated (retention: ${retentionDays} days). Sign in to sync.`);
      return;
    }

    try {
      await truthlensApi.updateProfile(
        {
          retention_days: retentionDays,
          notify_high_risk: notifyHighRisk,
          notify_weekly_digest: false,
        },
        session.access_token,
      );
      setSavedNotice(`Preferences saved to Supabase (retention: ${retentionDays} days).`);
    } catch (err) {
      setErrorNotice(
        err instanceof Error
          ? err.message
          : 'Could not persist preferences (ensure backend service role key is set).',
      );
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#172033]">Settings</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Account details, data retention, and notification preferences.
        </p>
      </div>

      {savedNotice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-[#16A34A]/25 bg-[#16A34A]/5 p-3 text-xs text-[#15803D]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      ) : null}

      {errorNotice ? (
        <div
          role="alert"
          className="rounded-lg border border-[#DC2626]/25 bg-[#DC2626]/5 p-3 text-xs text-[#B91C1C]"
        >
          {errorNotice}
        </div>
      ) : null}

      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[#172033]">Account</h2>
        <div className="grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <span className="block text-xs text-[#64748B]">Email</span>
            <span className="mt-0.5 block font-mono text-xs text-[#172033]">
              {user?.email ?? 'Not signed in'}
            </span>
          </div>
          <div>
            <span className="block text-xs text-[#64748B]">Auth status</span>
            <span className="mt-0.5 block text-xs text-[#172033]">
              {supabaseConfigured ? 'Supabase Auth active' : 'Preview mode'}
            </span>
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#172033]">Privacy &amp; notifications</h2>
        <div>
          <label htmlFor="retentionSelect" className="block text-xs font-medium text-[#172033]">
            Scan retention window
          </label>
          <select
            id="retentionSelect"
            value={retentionDays}
            onChange={(e) => setRetentionDays(Number(e.target.value))}
            className="mt-1.5 w-full max-w-xs rounded-lg border border-[#E5EAF1] bg-white px-3 py-2 text-sm text-[#172033] focus:border-[#2563EB] focus:outline-none"
          >
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
            <option value={365}>365 days</option>
          </select>
        </div>

        <label className="flex items-center justify-between gap-4 text-sm text-[#172033]">
          <span>Notify when an investigation flags High or Critical risk</span>
          <input
            type="checkbox"
            checked={notifyHighRisk}
            onChange={(e) => setNotifyHighRisk(e.target.checked)}
            className="h-4 w-4 accent-[#2563EB]"
          />
        </label>

        <div>
          <Button size="sm" onClick={handleSave}>
            Save changes
          </Button>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[#DC2626]">Delete account</h2>
        <p className="text-xs text-[#64748B]">
          Removes your profile, scan history, and uploaded file metadata via cascading deletion.
        </p>
        {!confirmDeletion ? (
          <Button variant="danger" size="sm" onClick={() => setConfirmDeletion(true)}>
            Delete account
          </Button>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DC2626]/25 bg-[#DC2626]/5 p-3 text-xs text-[#991B1B]">
            <span>
              Delete your account directly via your Supabase Auth administrator or contact support.
            </span>
            <Button variant="secondary" size="sm" onClick={() => setConfirmDeletion(false)}>
              Cancel
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
