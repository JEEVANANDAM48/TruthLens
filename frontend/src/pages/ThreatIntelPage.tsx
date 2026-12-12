import { AlertTriangle, BookOpen, Globe, Info, Radio, ShieldAlert } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';

const THREAT_PATTERNS = [
  {
    category: 'Credential Phishing & Lookalike Domains',
    indicators: [
      'Hyphenated verification subdomains mimicking financial or identity providers',
      'Newly registered domains paired with short-lived TLS certificates',
      'Unexpected OAuth or single-sign-on consent prompts from unverified links',
    ],
    guidance:
      'Open a separate browser tab and navigate directly to the institution’s bookmarked domain rather than following embedded message links.',
  },
  {
    category: 'Executive & Family Voice-Cloning Scams',
    indicators: [
      'Urgent wire transfer or gift-card requests over phone or voice note',
      'Refusal to corroborate through an established secondary channel',
      'Unnatural breathing pauses or spectral smoothing over VoIP lines',
    ],
    guidance:
      'Establish a pre-agreed verbal verification phrase or call back using a trusted directory number.',
  },
  {
    category: 'Synthetic Media & Manipulated Documents',
    indicators: [
      'Missing or stripped C2PA content credentials on high-stakes breaking imagery',
      'Inconsistent lighting reflections, warped text, or unnatural skin-boundary blending',
      'High-pressure framing urging immediate resharing before fact-checking',
    ],
    guidance:
      'Look for original source publication records and treat unverified viral screenshots with caution.',
  },
];

export function ThreatIntelPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F5F7FB]">
            Threat Intelligence &amp; Safety Guidance
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Transparent distinction between live threat telemetry and curated educational reference
            material.
          </p>
        </div>
        <Badge className="border-slate-500/35 bg-slate-500/15 text-slate-300">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Static Educational Baseline
        </Badge>
      </div>

      {/* Live Feed Honest Status Card */}
      <Card className="border-[#21C5E8]/25 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Radio className="mt-0.5 h-5 w-5 text-[#21C5E8]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[#F5F7FB]">
                Live Threat Intelligence Feeds (Scheduled for Phase 2)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                External URL reputation feeds, active phishing domain advisories, and live campaign
                telemetry are not yet connected in Phase 1. TruthLens does not display fabricated
                live threat counters.
              </p>
            </div>
          </div>
          <Badge className="border-[#E8A33C]/40 bg-[#E8A33C]/15 text-[#E8A33C]">
            Feed Status: Offline / Planned
          </Badge>
        </div>
      </Card>

      {/* Curated Static Educational Catalog */}
      <div className="grid gap-5 lg:grid-cols-3">
        {THREAT_PATTERNS.map((item) => (
          <Card key={item.category} className="flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <ShieldAlert className="h-5 w-5 text-[#E8A33C]" aria-hidden="true" />
                <span className="font-mono text-[10px] uppercase text-slate-400">
                  Educational Guide
                </span>
              </div>
              <h3 className="mt-3 text-base font-semibold text-[#F5F7FB]">{item.category}</h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                {item.indicators.map((ind) => (
                  <li key={ind} className="flex items-start gap-2">
                    <AlertTriangle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E8A33C]"
                      aria-hidden="true"
                    />
                    <span>{ind}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 rounded-lg border border-slate-500/20 bg-[#080F1D]/80 p-3 text-xs text-slate-300">
              <span className="flex items-center gap-1.5 font-semibold text-[#20B889]">
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                Recommended Practice
              </span>
              <p className="mt-1 text-slate-400">{item.guidance}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Info className="h-4 w-4 text-[#21C5E8]" aria-hidden="true" />
        <span>
          Always verify urgent financial, legal, or credential requests through an independent trusted
          channel.
        </span>
      </div>
    </div>
  );
}
