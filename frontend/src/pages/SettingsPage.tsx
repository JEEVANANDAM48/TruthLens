import { useState } from 'react';
import { Bell, CheckCircle2, Lock, Shield, Trash2, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export function SettingsPage() {
  const { user, supabaseConfigured } = useAuth();
  const [retentionDays, setRetentionDays] = useState<number>(90);
  const [notifyHighRisk, setNotifyHighRisk] = useState(true);
  const [notifyDigest, setNotifyDigest] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [confirmDeletion, setConfirmDeletion] = useState(false);

  const handleSavePreferences = () => {
    setSavedBanner(
      supabaseConfigured && user
        ? `Preferences staged (retention: ${retentionDays} days). Profile sync activates with live Supabase session.`
        : `Preferences updated locally (retention: ${retentionDays} days). Connect Supabase Auth to persist across sessions.`,
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F5F7FB]">
          Account &amp; Privacy Settings
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage profile details, security posture, artifact retention, and notification defaults.
        </p>
      </div>

      {savedBanner ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-[#20B889]/40 bg-[#20B889]/15 p-3 text-xs text-[#7ce6c4]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedBanner}</span>
        </div>
      ) : null}

      {/* Account Profile */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-semibold text-[#F5F7FB]">
          <User className="h-4 w-4 text-[#21C5E8]" aria-hidden="true" />
          Account Profile
        </div>
        <div className="grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <span className="block text-xs text-slate-400">Email</span>
            <span className="mt-1 block font-mono text-slate-200">
              {user?.email ?? 'Not signed in (Preview mode)'}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Authentication Provider</span>
            <span className="mt-1 block font-mono text-slate-200">
              Supabase Auth {supabaseConfigured ? '(Configured)' : '(Pending env config)'}
            </span>
          </div>
        </div>
      </Card>

      {/* Privacy & Retention */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-semibold text-[#F5F7FB]">
          <Shield className="h-4 w-4 text-[#20B889]" aria-hidden="true" />
          Privacy &amp; Data Retention
        </div>
        <p className="text-xs leading-relaxed text-slate-400">
          Uploaded artifacts are stored in a private Supabase bucket isolated by user ID and are
          never shared publicly or used for silent background tracking.
        </p>

        <div>
          <label htmlFor="retentionSelect" className="block text-xs font-medium text-slate-300">
            Automatic scan &amp; upload retention window
          </label>
          <select
            id="retentionSelect"
            value={retentionDays}
            onChange={(e) => setRetentionDays(Number(e.target.value))}
            className="mt-1.5 w-full max-w-xs rounded-lg border border-slate-500/30 bg-[#080F1D] px-3 py-2 text-sm text-[#F5F7FB] focus:border-[#21C5E8] focus:outline-none"
          >
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days (Default)</option>
            <option value={365}>365 days</option>
          </select>
        </div>
      </Card>

      {/* Notification Preferences */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-semibold text-[#F5F7FB]">
          <Bell className="h-4 w-4 text-[#8066E8]" aria-hidden="true" />
          Notification Preferences
        </div>
        <label className="flex items-center justify-between gap-4 text-sm text-slate-200">
          <span>Alert when an asynchronous video/audio job finishes with High or Critical risk</span>
          <input
            type="checkbox"
            checked={notifyHighRisk}
            onChange={(e) => setNotifyHighRisk(e.target.checked)}
            className="h-4 w-4 accent-[#21C5E8]"
          />
        </label>
        <label className="flex items-center justify-between gap-4 text-sm text-slate-200">
          <span>Weekly threat intelligence summary digest</span>
          <input
            type="checkbox"
            checked={notifyDigest}
            onChange={(e) => setNotifyDigest(e.target.checked)}
            className="h-4 w-4 accent-[#21C5E8]"
          />
        </label>
        <div className="pt-2">
          <Button size="sm" onClick={handleSavePreferences}>
            Save Preferences
          </Button>
        </div>
      </Card>

      {/* Security & Account Deletion */}
      <Card className="border-[#E45865]/30 p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-semibold text-[#FF8A95]">
          <Lock className="h-4 w-4" aria-hidden="true" />
          Danger Zone — Account Deletion
        </div>
        <p className="text-xs text-slate-400">
          Deleting your account cascades across profiles, scans, uploaded file metadata, trust
          reports, and private storage objects.
        </p>
        {!confirmDeletion ? (
          <Button variant="danger" size="sm" onClick={() => setConfirmDeletion(true)}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Request Account Deletion
          </Button>
        ) : (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#E45865]/40 bg-[#E45865]/10 p-3 text-xs text-slate-200">
            <span>
              Account deletion requires an authenticated Supabase session and backend confirmation
              endpoint (scheduled for Phase 2).
            </span>
            <Button variant="secondary" size="sm" onClick={() => setConfirmDeletion(false)}>
              Dismiss
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
