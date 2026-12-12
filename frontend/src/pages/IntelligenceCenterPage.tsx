import { useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import type { ScanCategory, TrustReport } from '../types/truthlens';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

interface CategoryOption {
  id: ScanCategory;
  label: string;
  icon: typeof Image;
  accept?: string;
  extensions?: string[];
  maxMb?: number;
  restriction: string;
}

const OPTIONS: CategoryOption[] = [
  {
    id: 'image',
    label: 'Image',
    icon: Image,
    accept: '.jpg,.jpeg,.png,.webp',
    extensions: ['.jpg', '.jpeg', '.png', '.webp'],
    maxMb: 15,
    restriction: 'Drag and drop or select a JPG, JPEG, PNG, or WebP image (up to 15 MB).',
  },
  {
    id: 'video',
    label: 'Video',
    icon: Video,
    accept: '.mp4,.webm,.mov',
    extensions: ['.mp4', '.webm', '.mov'],
    maxMb: 100,
    restriction: 'Upload an MP4 or WebM video (up to 100 MB, max 5 minutes).',
  },
  {
    id: 'audio',
    label: 'Audio',
    icon: AudioWaveform,
    accept: '.wav,.mp3,.m4a,.webm,.ogg,.flac',
    extensions: ['.wav', '.mp3', '.m4a', '.webm', '.ogg', '.flac'],
    maxMb: 25,
    restriction: 'Upload a WAV, MP3, M4A, or WebM audio clip (up to 25 MB, max 5 minutes).',
  },
  {
    id: 'text',
    label: 'Message',
    icon: MessageSquare,
    restriction:
      'Paste SMS, WhatsApp, or email text (at least 10 characters) to check for scam patterns.',
  },
  {
    id: 'url',
    label: 'Website / URL',
    icon: Globe,
    restriction:
      'Enter an http:// or https:// address to inspect domain structure and redirects safely.',
  },
];

function cacheTransientReport(report: TrustReport): void {
  try {
    sessionStorage.setItem(`truthlens_report_${report.scan_id}`, JSON.stringify(report));
  } catch {
    // Ignore storage quota errors
  }
}

export function IntelligenceCenterPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [category, setCategory] = useState<ScanCategory>('image');
  const [textInput, setTextInput] = useState('');
  const [senderContext, setSenderContext] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{ title: string; detail: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadPercent, setUploadPercent] = useState<number>(0);
  const [progressStage, setProgressStage] = useState<string>('');

  const current = OPTIONS.find((opt) => opt.id === category) ?? OPTIONS[0];

  const handleSelectCategory = (next: ScanCategory) => {
    setCategory(next);
    setSelectedFile(null);
    setIsDragging(false);
    setErrorMessage(null);
    setStatusNotice(null);
    setUploadPercent(0);
    setProgressStage('');
  };

  const validateAndSetFile = (file: File | null) => {
    setErrorMessage(null);
    setStatusNotice(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.size === 0) {
      setErrorMessage('The selected file is empty.');
      setSelectedFile(null);
      return;
    }
    if (current.extensions) {
      const lower = file.name.toLowerCase();
      const validExt = current.extensions.some((ext) => lower.endsWith(ext));
      if (!validExt) {
        setErrorMessage(
          `Unsupported file format. Allowed: ${current.extensions.join(', ')}.`,
        );
        setSelectedFile(null);
        return;
      }
    }
    if (current.maxMb && file.size > current.maxMb * 1024 * 1024) {
      setErrorMessage(`File must be ${current.maxMb} MB or smaller.`);
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    validateAndSetFile(event.target.files?.[0] ?? null);
  };

  const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    validateAndSetFile(event.dataTransfer.files?.[0] ?? null);
  };

  const pollBackgroundJob = async (jobId: string, token: string): Promise<TrustReport> => {
    const maxAttempts = 90;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      await new Promise((r) => setTimeout(r, 1500));
      const status = await truthlensApi.getJobStatus(jobId, token);
      setProgressStage(status.progress_message || 'Running analysis...');
      if (status.report) {
        return status.report;
      }
      if (status.processing_status === 'failed') {
        throw new ApiError(status.error_message || 'Background analysis failed.', 500);
      }
    }
    throw new ApiError('Analysis timed out waiting for background job completion.', 504);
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
      setErrorMessage(`Please select a ${current.label.toLowerCase()} file first.`);
      return;
    }

    if (!session?.access_token) {
      setStatusNotice({
        title: 'Sign in required to run analysis',
        detail: 'Sign in with your TruthLens account to run detection and save your report.',
      });
      return;
    }

    setSubmitting(true);
    setUploadPercent(0);
    setProgressStage('Submitting...');

    try {
      let report: TrustReport;
      if (category === 'text') {
        setProgressStage('Analyzing message patterns...');
        report = await truthlensApi.analyzeText(
          textInput.trim(),
          senderContext.trim() || undefined,
          session.access_token,
        );
      } else if (category === 'url') {
        setProgressStage('Checking URL safety and redirects...');
        report = await truthlensApi.analyzeUrl(urlInput.trim(), session.access_token);
      } else if (selectedFile) {
        setProgressStage(`Uploading ${current.label.toLowerCase()}...`);
        const res = await truthlensApi.analyzeMediaWithProgress(
          category as 'image' | 'video' | 'audio',
          selectedFile,
          session.access_token,
          (pct) => {
            setUploadPercent(pct);
            if (pct >= 100) {
              setProgressStage(`Running ${current.label.toLowerCase()} detection model...`);
            }
          },
        );
        if (res.kind === 'job') {
          setProgressStage(res.data.message);
          report = await pollBackgroundJob(res.data.job_id, session.access_token);
        } else {
          report = res.data;
        }
      } else {
        return;
      }

      cacheTransientReport(report);
      navigate(`/app/reports/${report.scan_id}`, { state: { report } });
    } catch (err) {
      if (err instanceof ApiError) {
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

      {/* Five Active Selectable Options */}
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
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748B]">{current.label} check</span>
            <Badge className="border-[#16A34A]/25 bg-[#16A34A]/10 text-[#15803D]">
              Active
            </Badge>
          </div>

          {category === 'text' ? (
            <div className="space-y-3">
              <div>
                <label htmlFor="senderContext" className="block text-xs font-medium text-[#64748B]">
                  Sender or channel (optional, e.g. SMS, WhatsApp, Email)
                </label>
                <input
                  id="senderContext"
                  type="text"
                  value={senderContext}
                  onChange={(e) => setSenderContext(e.target.value)}
                  placeholder="WhatsApp from unknown number"
                  className="mt-1 w-full rounded-lg border border-[#E5EAF1] bg-white px-3.5 py-2 text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="messageInput" className="block text-sm font-medium text-[#172033]">
                  Paste the suspicious message
                </label>
                <textarea
                  id="messageInput"
                  rows={6}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Paste the SMS, WhatsApp message, or email here..."
                  className="mt-1.5 w-full rounded-lg border border-[#E5EAF1] bg-white px-3.5 py-2.5 text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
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
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  'flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-10 text-center transition-colors',
                  isDragging
                    ? 'border-[#2563EB] bg-[#2563EB]/5'
                    : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#2563EB]',
                )}
              >
                <FileUp className="h-6 w-6 text-[#64748B]" aria-hidden="true" />
                <span className="mt-2.5 text-sm font-medium text-[#172033]">
                  {selectedFile
                    ? selectedFile.name
                    : category === 'image'
                      ? 'Drag and drop an image, or click to browse'
                      : category === 'video'
                        ? 'Drag and drop a video, or click to upload'
                        : 'Drag and drop an audio file, or click to upload'}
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
            <div className="space-y-1.5" role="status" aria-live="polite">
              <div className="flex justify-between text-xs text-[#64748B]">
                <span>{progressStage || 'Analyzing...'}</span>
                {['image', 'video', 'audio'].includes(category) ? (
                  <span className="font-mono">{uploadPercent}% uploaded</span>
                ) : null}
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                <div
                  className={cn(
                    'h-full rounded-full bg-[#2563EB] transition-all duration-200',
                    uploadPercent >= 100 || !['image', 'video', 'audio'].includes(category)
                      ? 'w-full animate-pulse'
                      : '',
                  )}
                  style={
                    ['image', 'video', 'audio'].includes(category) && uploadPercent < 100
                      ? { width: `${Math.max(8, uploadPercent)}%` }
                      : undefined
                  }
                />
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
              className="flex items-start justify-between gap-3 rounded-lg border border-[#2563EB]/25 bg-[#2563EB]/5 p-3 text-xs text-[#172033]"
            >
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                <div>
                  <p className="font-medium">{statusNotice.title}</p>
                  <p className="mt-0.5 text-[#64748B]">{statusNotice.detail}</p>
                </div>
              </div>
              {!session ? (
                <Link to="/auth?mode=login" className="shrink-0 font-medium text-[#2563EB] hover:underline">
                  Sign in
                </Link>
              ) : null}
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
