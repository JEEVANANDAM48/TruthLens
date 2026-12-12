import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  AudioWaveform,
  FileUp,
  Globe,
  Image,
  Info,
  MessageSquareWarning,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ApiError, truthlensApi } from '../lib/api';
import { cn } from '../lib/utils';
import type { ScanCategory } from '../types/truthlens';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

interface CategorySpec {
  id: ScanCategory;
  label: string;
  icon: typeof Image;
  phase: string;
  accept?: string;
  maxMb?: number;
  guidance: string;
}

const CATEGORIES: CategorySpec[] = [
  {
    id: 'image',
    label: 'Image Authenticity',
    icon: Image,
    phase: 'Phase 2 Engine',
    accept: '.png,.jpg,.jpeg,.webp',
    maxMb: 15,
    guidance: 'Supports PNG, JPEG, or WebP up to 15 MB. Verified via binary magic-byte inspection.',
  },
  {
    id: 'video',
    label: 'Video Deepfake',
    icon: Video,
    phase: 'Phase 3 Async Pipeline',
    accept: '.mp4,.mov,.webm',
    maxMb: 100,
    guidance: 'Supports MP4, MOV, or WebM up to 100 MB. Routed to background workers in Phase 3.',
  },
  {
    id: 'audio',
    label: 'Synthetic Audio',
    icon: AudioWaveform,
    phase: 'Phase 3 Async Pipeline',
    accept: '.wav,.mp3,.ogg,.flac,.m4a',
    maxMb: 25,
    guidance: 'Supports WAV, MP3, OGG, FLAC, or M4A up to 25 MB. Uses Librosa spectral checks in Phase 3.',
  },
  {
    id: 'text',
    label: 'Scam Message',
    icon: MessageSquareWarning,
    phase: 'Phase 2 Engine',
    guidance:
      'Paste SMS, email, or chat messages to inspect sender claims, urgency coercion, impersonation, and embedded lures.',
  },
  {
    id: 'url',
    label: 'Suspicious URL',
    icon: Globe,
    phase: 'Phase 2 Engine',
    guidance:
      'Inspects scheme, lookalike hostnames, DNS resolution, TLS posture, and reputation behind SSRF private-IP guards.',
  },
];

export function IntelligenceCenterPage() {
  const { session } = useAuth();
  const [activeCategory, setActiveCategory] = useState<ScanCategory>('text');
  const [textInput, setTextInput] = useState('');
  const [senderContext, setSenderContext] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiFeedback, setApiFeedback] = useState<{
    tone: 'info' | 'error';
    title: string;
    detail: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const spec = CATEGORIES.find((c) => c.id === activeCategory) ?? CATEGORIES[0];

  const handleCategoryChange = (next: ScanCategory) => {
    setActiveCategory(next);
    setSelectedFile(null);
    setValidationError(null);
    setApiFeedback(null);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setValidationError(null);
    setApiFeedback(null);
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (spec.maxMb && file.size > spec.maxMb * 1024 * 1024) {
      setValidationError(`Selected file exceeds the ${spec.maxMb} MB limit for ${spec.label}.`);
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setValidationError(null);
    setApiFeedback(null);

    if (activeCategory === 'text' && textInput.trim().length < 10) {
      setValidationError('Enter at least 10 characters of message content to analyze.');
      return;
    }

    if (activeCategory === 'url') {
      try {
        const parsed = new URL(urlInput.trim());
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          setValidationError('Only http:// and https:// URLs are permitted.');
          return;
        }
      } catch {
        setValidationError('Enter a valid URL including https:// or http://.');
        return;
      }
    }

    if (['image', 'video', 'audio'].includes(activeCategory) && !selectedFile) {
      setValidationError(`Select a valid ${activeCategory} file before submitting.`);
      return;
    }

    if (!session?.access_token) {
      setApiFeedback({
        tone: 'info',
        title: 'Authentication required for live API submission',
        detail:
          'Client-side validation passed. Sign in with Supabase Auth to transmit requests to /api/v1/analyze/*. Live ML detection models activate in Phase 2 & Phase 3.',
      });
      return;
    }

    setSubmitting(true);
    try {
      if (activeCategory === 'text') {
        await truthlensApi.analyzeText(textInput.trim(), senderContext.trim(), session.access_token);
      } else if (activeCategory === 'url') {
        await truthlensApi.analyzeUrl(urlInput.trim(), session.access_token);
      } else if (selectedFile) {
        await truthlensApi.analyzeMedia(
          activeCategory as 'image' | 'video' | 'audio',
          selectedFile,
          session.access_token,
        );
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 501) {
        setApiFeedback({
          tone: 'info',
          title: 'Validated by FastAPI — Engine Scheduled',
          detail: err.message,
        });
      } else if (err instanceof ApiError) {
        setApiFeedback({
          tone: 'error',
          title: `Validation or Request Error (${err.status})`,
          detail: err.message,
        });
      } else {
        setApiFeedback({
          tone: 'error',
          title: 'Backend unreachable',
          detail: 'Could not reach the TruthLens FastAPI server. Ensure it is running on port 8000.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F5F7FB]">
            Intelligence Center
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Unified digital verification workspace. Files and text are never transmitted until you
            explicitly submit an investigation.
          </p>
        </div>
        <Badge className="border-[#21C5E8]/35 bg-[#21C5E8]/10 text-[#21C5E8]">
          Explicit User Action Only
        </Badge>
      </div>

      {/* Category Switcher */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5" role="tablist" aria-label="Analysis categories">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const selected = cat.id === activeCategory;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => handleCategoryChange(cat.id)}
              className={cn(
                'flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors',
                selected
                  ? 'border-[#21C5E8]/60 bg-[#10243C] text-[#F5F7FB]'
                  : 'border-slate-500/20 bg-[#0C172B]/70 text-slate-400 hover:border-slate-400/40 hover:text-slate-200',
              )}
            >
              <Icon
                className={cn('h-4 w-4', selected ? 'text-[#21C5E8]' : 'text-slate-400')}
                aria-hidden="true"
              />
              <span className="mt-2.5 text-xs font-semibold">{cat.label}</span>
              <span className="mt-0.5 font-mono text-[10px] text-slate-400">{cat.phase}</span>
            </button>
          );
        })}
      </div>

      {/* Dedicated Input Experience */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-8">
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-500/20 pb-4">
              <div>
                <h2 className="text-base font-semibold text-[#F5F7FB]">{spec.label}</h2>
                <p className="mt-1 text-xs text-slate-400">{spec.guidance}</p>
              </div>
              <Badge className="border-slate-500/35 bg-slate-500/15 text-slate-300">
                {spec.phase}
              </Badge>
            </div>

            {activeCategory === 'text' ? (
              <div className="space-y-4">
                <div>
                  <label htmlFor="senderContext" className="block text-xs font-medium text-slate-300">
                    Claimed sender or channel (optional)
                  </label>
                  <input
                    id="senderContext"
                    type="text"
                    value={senderContext}
                    onChange={(e) => setSenderContext(e.target.value)}
                    placeholder="e.g., SMS claiming to be Bank Security Desk"
                    className="mt-1.5 w-full rounded-lg border border-slate-500/30 bg-[#080F1D] px-3.5 py-2.5 text-sm text-[#F5F7FB] placeholder:text-slate-500 focus:border-[#21C5E8] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="scamMessage" className="block text-xs font-medium text-slate-300">
                    Suspicious message content
                  </label>
                  <textarea
                    id="scamMessage"
                    rows={6}
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder="Paste the suspicious email, SMS, or direct message here..."
                    className="mt-1.5 w-full rounded-lg border border-slate-500/30 bg-[#080F1D] px-3.5 py-3 text-sm text-[#F5F7FB] placeholder:text-slate-500 focus:border-[#21C5E8] focus:outline-none"
                  />
                </div>
              </div>
            ) : activeCategory === 'url' ? (
              <div className="space-y-4">
                <div>
                  <label htmlFor="targetUrl" className="block text-xs font-medium text-slate-300">
                    URL to inspect
                  </label>
                  <input
                    id="targetUrl"
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://example.com/login"
                    className="mt-1.5 w-full rounded-lg border border-slate-500/30 bg-[#080F1D] px-3.5 py-2.5 font-mono text-sm text-[#F5F7FB] placeholder:text-slate-500 focus:border-[#21C5E8] focus:outline-none"
                  />
                </div>
                <div className="rounded-lg border border-slate-500/20 bg-[#080F1D]/80 p-3.5 text-xs text-slate-300">
                  <p className="font-semibold text-[#F5F7FB]">What TruthLens inspects safely:</p>
                  <ul className="mt-1.5 space-y-1 text-slate-400">
                    <li>• Hostname structure, punycode/homoglyph indicators, and embedded ports.</li>
                    <li>• DNS resolution verified against private/loopback/metadata IP ranges (SSRF guard).</li>
                    <li>• Redirect chain capped at 3 hops with re-validation on every hop.</li>
                  </ul>
                </div>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="mediaUpload"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-500/35 bg-[#080F1D]/70 px-6 py-10 text-center transition-colors hover:border-[#21C5E8]/60"
                >
                  <FileUp className="h-8 w-8 text-[#21C5E8]" aria-hidden="true" />
                  <span className="mt-3 text-sm font-medium text-[#F5F7FB]">
                    {selectedFile ? selectedFile.name : `Select a ${activeCategory} file to validate`}
                  </span>
                  <span className="mt-1 text-xs text-slate-400">
                    {selectedFile
                      ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • Ready for validation`
                      : `Accepted: ${spec.accept} • Max ${spec.maxMb} MB`}
                  </span>
                  <input
                    id="mediaUpload"
                    type="file"
                    accept={spec.accept}
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>
            )}

            {validationError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-[#E45865]/40 bg-[#E45865]/15 p-3 text-xs text-[#FF8A95]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{validationError}</span>
              </div>
            ) : null}

            {apiFeedback ? (
              <div
                role="status"
                className={cn(
                  'flex items-start gap-2 rounded-lg border p-3.5 text-xs',
                  apiFeedback.tone === 'error'
                    ? 'border-[#E45865]/40 bg-[#E45865]/15 text-[#FF8A95]'
                    : 'border-[#21C5E8]/35 bg-[#21C5E8]/10 text-slate-200',
                )}
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#21C5E8]" aria-hidden="true" />
                <div>
                  <p className="font-semibold">{apiFeedback.title}</p>
                  <p className="mt-0.5 text-slate-300">{apiFeedback.detail}</p>
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs text-slate-400">
                Phase 1 validates inputs securely and discloses planned engine status honestly.
              </span>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Validating...' : `Submit ${spec.label}`}
              </Button>
            </div>
          </form>
        </Card>

        {/* Privacy & Boundary Sidebar */}
        <Card className="p-6 lg:col-span-4 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F7FB]">
            <ShieldCheck className="h-4 w-4 text-[#20B889]" aria-hidden="true" />
            Handling &amp; Security Guarantees
          </div>
          <ul className="space-y-3 text-xs leading-relaxed text-slate-400">
            <li>
              <strong className="text-slate-200">No silent transmission:</strong> Selecting a file
              or typing in this workspace stays local until you click Submit.
            </li>
            <li>
              <strong className="text-slate-200">Binary magic-byte checks:</strong> Uploaded files
              are never executed and are rejected if binary headers do not match the declared
              modality.
            </li>
            <li>
              <strong className="text-slate-200">Calibrated reporting:</strong> When live engines
              run in Phase 2/3, risk score and model confidence remain separated and inconclusive
              outcomes are never masked.
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
