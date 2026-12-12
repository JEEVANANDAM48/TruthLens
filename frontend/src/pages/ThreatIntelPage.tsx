import { AlertTriangle, BookOpen, ShieldCheck } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';

const GUIDES = [
  {
    title: 'Phishing & lookalike links',
    indicators: [
      'Extra words or hyphens mimicking banks or login portals',
      'Urgent password-reset or account-suspension prompts',
    ],
    tip: 'Open a new tab and type the official website address directly instead of clicking the link.',
  },
  {
    title: 'Voice & impersonation scams',
    indicators: [
      'Urgent requests for wire transfers, gift cards, or OTP codes',
      'Pressure not to hang up or check with anyone else',
    ],
    tip: 'Call the person or organization back on a known, trusted phone number.',
  },
  {
    title: 'Manipulated images & video',
    indicators: [
      'Missing camera metadata or content provenance',
      'Warped edges, mismatched lighting, or unnatural lip movement',
    ],
    tip: 'Verify whether trusted news or original sources published the same clip.',
  },
];

export function ThreatIntelPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#172033]">
            Threat Intelligence
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Common scam patterns and safety guidance.
          </p>
        </div>
        <Badge className="border-[#E5EAF1] bg-white text-[#64748B]">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Static Reference Guide
        </Badge>
      </div>

      <Card variant="subtle" className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-[#172033]">
            <ShieldCheck className="h-4 w-4 text-[#0EA5A4]" aria-hidden="true" />
            Message scam &amp; URL structural checks are active in New Analysis. External commercial
            threat feeds are not configured in this environment.
          </span>
          <span className="font-mono text-[#64748B]">Reference Only</span>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {GUIDES.map((guide) => (
          <Card key={guide.title} className="flex flex-col justify-between p-5">
            <div>
              <h2 className="text-sm font-semibold text-[#172033]">{guide.title}</h2>
              <ul className="mt-3 space-y-2 text-xs text-[#64748B]">
                {guide.indicators.map((ind) => (
                  <li key={ind} className="flex items-start gap-2">
                    <AlertTriangle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]"
                      aria-hidden="true"
                    />
                    <span>{ind}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-4 border-t border-[#E5EAF1] pt-3 text-xs text-[#172033]">
              <span className="font-medium">Tip:</span> {guide.tip}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
