import { useState } from 'react';
import { ArrowRight, CheckCircle2, FileCheck2, Globe, Image, MessageSquare } from 'lucide-react';
import { cn } from '../../lib/utils';

type WorkflowMode = 'image' | 'message' | 'url';

const WORKFLOW_EXAMPLES: Record<
  WorkflowMode,
  {
    label: string;
    icon: typeof Image;
    sampleInput: string;
    checks: string[];
    verdict: string;
    score: string;
    tone: string;
  }
> = {
  image: {
    label: 'Image',
    icon: Image,
    sampleInput: 'press_photo_upload.png',
    checks: ['Magic-byte verification', 'Artifact & metadata check', 'Provenance lookup'],
    verdict: 'High Risk',
    score: '76 / 100',
    tone: 'text-[#DC2626] bg-[#DC2626]/10 border-[#DC2626]/20',
  },
  message: {
    label: 'Message',
    icon: MessageSquare,
    sampleInput: '"Verify your account within 30 mins..."',
    checks: ['Urgency pattern scan', 'Impersonation check', 'Embedded link extraction'],
    verdict: 'Moderate Risk',
    score: '54 / 100',
    tone: 'text-[#D97706] bg-[#D97706]/10 border-[#D97706]/20',
  },
  url: {
    label: 'Website / URL',
    icon: Globe,
    sampleInput: 'https://account-verify.example',
    checks: ['SSRF & IP validation', 'Domain structure check', 'TLS & reputation lookup'],
    verdict: 'High Risk',
    score: '82 / 100',
    tone: 'text-[#DC2626] bg-[#DC2626]/10 border-[#DC2626]/20',
  },
};

export function WorkflowVisual() {
  const [mode, setMode] = useState<WorkflowMode>('image');
  const current = WORKFLOW_EXAMPLES[mode];

  return (
    <div className="rounded-xl border border-[#E5EAF1] bg-[#F8FAFC] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EAF1] pb-3.5">
        <span className="text-xs font-medium text-[#64748B]">Verification workflow preview</span>
        <div className="flex gap-1" role="tablist" aria-label="Verification workflow examples">
          {(Object.keys(WORKFLOW_EXAMPLES) as WorkflowMode[]).map((key) => {
            const item = WORKFLOW_EXAMPLES[key];
            const Icon = item.icon;
            const active = key === mode;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(key)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  active
                    ? 'bg-[#172033] text-white'
                    : 'text-[#64748B] hover:bg-white hover:text-[#172033]',
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Clean 3-Stage Workflow */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {/* Step 1: Input */}
        <div className="rounded-lg border border-[#E5EAF1] bg-white p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B]">
            <span>1. Input</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
          </div>
          <p className="mt-2 truncate font-mono text-xs font-medium text-[#172033]">
            {current.sampleInput}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">Submitted explicitly by user</p>
        </div>

        {/* Step 2: Checks */}
        <div className="rounded-lg border border-[#E5EAF1] bg-white p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B]">
            <span>2. Checks</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
          </div>
          <ul className="mt-2 space-y-1.5">
            {current.checks.map((check) => (
              <li key={check} className="flex items-center gap-1.5 text-xs text-[#172033]">
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0 text-[#0EA5A4]"
                  aria-hidden="true"
                />
                <span className="truncate">{check}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Step 3: Report */}
        <div className="rounded-lg border border-[#E5EAF1] bg-white p-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B]">
            <span>3. Report</span>
            <FileCheck2 className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span
              className={cn(
                'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
                current.tone,
              )}
            >
              {current.verdict}
            </span>
            <span className="font-mono text-xs font-semibold text-[#172033]">{current.score}</span>
          </div>
          <p className="mt-1.5 text-[11px] text-[#64748B]">
            Clear summary + next steps
          </p>
        </div>
      </div>

      <p className="mt-3 text-[11px] text-[#64748B]">
        Example workflow preview — live analysis models activate in Phase 2.
      </p>
    </div>
  );
}
