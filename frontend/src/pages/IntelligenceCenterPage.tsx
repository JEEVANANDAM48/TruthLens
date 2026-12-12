import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  AudioWaveform,
  FileUp,
  Globe,
  Image,
  Info,
  MessageSquare,
  Video,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ApiError, truthlensApi } from '../lib/api';
import { cn } from '../lib/utils';
import type { ScanCategory } from '../types/truthlens';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

interface CategoryOption {
  id: ScanCategory;
  label: string;
  icon: typeof Image;
  accept?: string;
  maxMb?: number;
  restriction: string;
}

const OPTIONS: CategoryOption[] = [
  {
    id: 'image',
    label: 'Image',
    icon: Image,
    accept: '.png,.jpg,.jpeg,.webp',
    maxMb: 15,
    restriction: 'PNG, JPG, or WebP up to 15 MB.',
  },
  {
    id: 'video',
    label: 'Video',
    icon: Video,
    accept: '.mp4,.mov,.webm',
    maxMb: 100,
    restriction: 'MP4, MOV, or WebM up to 100 MB.',
  },
  {
    id: 'audio',
    label: 'Audio',
    icon: AudioWaveform,
    accept: '.wav,.mp3,.ogg,.flac,.m4a',
    maxMb: 25,
    restriction: 'WAV, MP3, OGG, FLAC, or M4A up to 25 MB.',
  },
  {
    id: 'text',
    label: 'Message',
    icon: MessageSquare,
    restriction: 'Paste an SMS, email, or chat message (at least 10 characters).',
  },
  {
    id: 'url',
    label: 'Website / URL',
    icon: Globe,
    restriction: 'Enter a public http:// or https:// website address.',
  },
];

export function IntelligenceCenterPage() {
  const { session } = useAuth();
  const [category, setCategory] = useState<ScanCategory>('image');
  const [textInput, setTextInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{ title: string; detail: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const current = OPTIONS.find((opt) => opt.id === category) ?? OPTIONS[0];

  const handleSelectCategory = (next: ScanCategory) => {
    setCategory(next);
    setSelectedFile(null);
    setErrorMessage(null);
    setStatusNotice(null);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    setStatusNotice(null);
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (current.maxMb && file.size > current.maxMb * 1024 * 1024) {
      setErrorMessage(`File must be ${current.maxMb} MB or smaller.`);
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setStatusNotice(null);

    if (category === 'text' && textInput.trim().length < 10) {
      setErrorMessage('Please paste at least 10 characters to analyze.');
      return;
    }

    if (category === 'url') {
      try {
        const parsed = new URL(urlInput.trim());
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          setErrorMessage('Only http:// and https:// addresses are supported.');
          return;
        }
      } catch {
        setErrorMessage('Please enter a valid website address (e.g. https://example.com).');
        return;
      }
    }

    if (['image', 'video', 'audio'].includes(category) && !selectedFile) {
      setErrorMessage(`Please choose a ${current.label.toLowerCase()} file first.`);
      return;
    }

    if (!session?.access_token) {
      setStatusNotice({
        title: 'Sign in required to run analysis',
        detail:
          'Your input passed validation. Sign in with Supabase Auth to submit to the API (detection models activate in Phase 2/3).',
      });
      return;
    }

    setSubmitting(true);
    try {
      if (category === 'text') {
        await truthlensApi.analyzeText(textInput.trim(), undefined, session.access_token);
      } else if (category === 'url') {
        await truthlensApi.analyzeUrl(urlInput.trim(), session.access_token);
      } else if (selectedFile) {
        await truthlensApi.analyzeMedia(
          category as 'image' | 'video' | 'audio',
          selectedFile,
          session.access_token,
        );
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 501) {
        setStatusNotice({
          title: 'Input validated — detection engine scheduled',
          detail: err.message,
        });
      } else if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Could not connect to the backend API.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#172033]">New Analysis</h1>
        <p className="mt-1 text-sm text-[#64748B]">Choose what you want to check.</p>
      </div>

      {/* Five Simple Selectable Options */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Analysis categories">
        {OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = opt.id === category;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectCategory(opt.id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors',
                active
                  ? 'border-[#172033] bg-[#172033] text-white'
                  : 'border-[#E5EAF1] bg-white text-[#64748B] hover:border-[#CBD5E1] hover:text-[#172033]',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Single Clean Input Area */}
      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {category === 'text' ? (
            <div>
              <label htmlFor="messageInput" className="block text-sm font-medium text-[#172033]">
                Paste the suspicious message
              </label>
              <textarea
                id="messageInput"
                rows={6}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Paste the email, SMS, or chat message here..."
                className="mt-2 w-full rounded-lg border border-[#E5EAF1] bg-white px-3.5 py-2.5 text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          ) : category === 'url' ? (
            <div>
              <label htmlFor="urlInput" className="block text-sm font-medium text-[#172033]">
                Enter a website address
              </label>
              <input
                id="urlInput"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com"
                className="mt-2 w-full rounded-lg border border-[#E5EAF1] bg-white px-3.5 py-2.5 font-mono text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          ) : (
            <div>
              <label
                htmlFor="fileInput"
                className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-6 py-10 text-center transition-colors hover:border-[#2563EB]"
              >
                <FileUp className="h-6 w-6 text-[#64748B]" aria-hidden="true" />
                <span className="mt-2.5 text-sm font-medium text-[#172033]">
                  {selectedFile
                    ? selectedFile.name
                    : category === 'image'
                      ? 'Drag and drop an image, or click to browse'
                      : category === 'video'
                        ? 'Upload a video'
                        : 'Upload an audio file'}
                </span>
                <span className="mt-1 text-xs text-[#64748B]">
                  {selectedFile
                    ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB selected`
                    : current.restriction}
                </span>
                <input
                  id="fileInput"
                  type="file"
                  accept={current.accept}
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>
          )}

          <p className="text-xs text-[#64748B]">{current.restriction}</p>

          {submitting ? (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-[#64748B]">
                <span>Checking input...</span>
                <span>Validating</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                <div className="h-full w-2/3 animate-pulse rounded-full bg-[#2563EB]" />
              </div>
            </div>
          ) : null}

          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#DC2626]/25 bg-[#DC2626]/5 p-3 text-xs text-[#B91C1C]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          {statusNotice ? (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-[#2563EB]/25 bg-[#2563EB]/5 p-3 text-xs text-[#172033]"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
              <div>
                <p className="font-medium">{statusNotice.title}</p>
                <p className="mt-0.5 text-[#64748B]">{statusNotice.detail}</p>
              </div>
            </div>
          ) : null}

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Analyzing...' : 'Analyze'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
