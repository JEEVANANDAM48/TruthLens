import { useState } from 'react';
import { Activity, Eye, Globe, ShieldAlert, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';

type SpecimenKey = 'image' | 'audio' | 'url';

interface SpecimenMode {
  key: SpecimenKey;
  label: string;
  icon: typeof Eye;
  artifactName: string;
  riskLabel: string;
  riskTone: string;
  riskScore: number;
  confidencePct: number;
  provenance: string;
  signals: Array<{ name: string; detail: string; weight: string }>;
}

const MODES: SpecimenMode[] = [
  {
    key: 'image',
    label: 'Visual Forensics',
    icon: Eye,
    artifactName: 'executive_press_briefing.png',
    riskLabel: 'High Risk Specimen',
    riskTone: 'text-[#E45865] bg-[#E45865]/15 border-[#E45865]/40',
    riskScore: 76,
    confidencePct: 84,
    provenance: 'C2PA Absent',
    signals: [
      {
        name: 'Boundary blending artifact',
        detail: 'Jawline region (x: 42%, y: 31%) exhibits frequency discontinuity.',
        weight: 'Strong signal',
      },
      {
        name: 'Metadata consistency',
        detail: 'No camera EXIF or cryptographic content credentials embedded.',
        weight: 'Supporting',
      },
    ],
  },
  {
    key: 'audio',
    label: 'Acoustic Signal',
    icon: Activity,
    artifactName: 'urgent_wire_callback.wav',
    riskLabel: 'Moderate Risk Specimen',
    riskTone: 'text-[#E8A33C] bg-[#E8A33C]/15 border-[#E8A33C]/40',
    riskScore: 52,
    confidencePct: 68,
    provenance: 'Unavailable',
    signals: [
      {
        name: 'High-band spectral smoothing',
        detail: 'Harmonic roll-off above 7.2 kHz between 00:04.1s – 00:08.6s.',
        weight: 'Moderate signal',
      },
      {
        name: 'Telephony resampling',
        detail: 'Codec compression lowers certainty; flagged for human callback.',
        weight: 'Limitation',
      },
    ],
  },
  {
    key: 'url',
    label: 'URL & Phishing',
    icon: Globe,
    artifactName: 'hxxps://account-verify-portal[.]example',
    riskLabel: 'Critical Risk Specimen',
    riskTone: 'text-[#E45865] bg-[#E45865]/20 border-[#E45865]/50',
    riskScore: 91,
    confidencePct: 92,
    provenance: 'DNS + TLS Checked',
    signals: [
      {
        name: 'Lookalike brand structure',
        detail: 'Multi-hyphen domain mimics banking login route registered 3 days ago.',
        weight: 'Critical signal',
      },
      {
        name: 'Urgency credential lure',
        detail: 'Paired message demands immediate 2FA confirmation within 30 minutes.',
        weight: 'Corroborated',
      },
    ],
  },
];

export function HeroForensicCanvas() {
  const [activeKey, setActiveKey] = useState<SpecimenKey>('image');
  const current = MODES.find((m) => m.key === activeKey) ?? MODES[0];

  return (
    <div className="glass-surface rounded-2xl p-5 shadow-forensic">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-400/15 pb-4">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#21C5E8]" />
          <span className="font-mono text-xs uppercase tracking-wider text-slate-300">
            Interactive Forensic Specimen
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Forensic specimen modes">
          {MODES.map((mode) => {
            const Icon = mode.icon;
            const selected = mode.key === activeKey;
            return (
              <button
                key={mode.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveKey(mode.key)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
                  selected
                    ? 'bg-[#21C5E8]/15 text-[#21C5E8] border border-[#21C5E8]/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent hover:bg-white/5',
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inspection Viewport */}
      <div className="mt-4 grid gap-4 md:grid-cols-5">
        <div className="relative overflow-hidden rounded-xl border border-slate-500/20 bg-[#080F1D] p-4 md:col-span-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-mono truncate">{current.artifactName}</span>
            <span className="font-mono text-[#21C5E8]">{current.provenance}</span>
          </div>

          {/* Custom Forensic SVG Overlay */}
          <div className="mt-4 flex h-44 items-center justify-center rounded-lg border border-slate-700/60 bg-[#0B1528] relative overflow-hidden">
            {activeKey === 'image' ? (
              <svg viewBox="0 0 320 160" className="h-full w-full" aria-hidden="true">
                <defs>
                  <linearGradient id="scanSweep" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#21C5E8" stopOpacity="0" />
                    <stop offset="50%" stopColor="#21C5E8" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#21C5E8" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width="320" height="160" fill="#080F1D" />
                <g stroke="#1E3A5F" strokeWidth="0.75">
                  <line x1="0" y1="40" x2="320" y2="40" />
                  <line x1="0" y1="80" x2="320" y2="80" />
                  <line x1="0" y1="120" x2="320" y2="120" />
                  <line x1="80" y1="0" x2="80" y2="160" />
                  <line x1="160" y1="0" x2="160" y2="160" />
                  <line x1="240" y1="0" x2="240" y2="160" />
                </g>
                {/* Silhouette & Detection Reticle */}
                <circle cx="160" cy="64" r="28" fill="#10243C" stroke="#334155" />
                <path d="M110 144 C115 108, 205 108, 210 144" fill="#10243C" stroke="#334155" />
                <rect
                  x="118"
                  y="28"
                  width="84"
                  height="74"
                  rx="6"
                  fill="url(#scanSweep)"
                  stroke="#E45865"
                  strokeWidth="1.5"
                  strokeDasharray="5 3"
                />
                <text x="124" y="22" fill="#E45865" fontSize="9" fontFamily="JetBrains Mono">
                  ANOMALY REGION 0.76
                </text>
              </svg>
            ) : activeKey === 'audio' ? (
              <svg viewBox="0 0 320 160" className="h-full w-full" aria-hidden="true">
                <rect x="0" y="0" width="320" height="160" fill="#080F1D" />
                <rect x="116" y="18" width="92" height="124" fill="#E8A33C" fillOpacity="0.1" stroke="#E8A33C" strokeDasharray="4 3" />
                {[18, 28, 44, 60, 38, 72, 85, 52, 92, 88, 66, 48, 30, 56, 74, 40, 24, 34].map(
                  (height, idx) => (
                    <rect
                      key={idx}
                      x={22 + idx * 15}
                      y={80 - height / 2}
                      width="7"
                      height={height}
                      rx="3"
                      fill={idx >= 6 && idx <= 11 ? '#E8A33C' : '#21C5E8'}
                      fillOpacity={idx >= 6 && idx <= 11 ? 0.9 : 0.65}
                    />
                  ),
                )}
                <text x="120" y="14" fill="#E8A33C" fontSize="8.5" fontFamily="JetBrains Mono">
                  00:04.1 – 00:08.6 VOCODER BAND
                </text>
              </svg>
            ) : (
              <svg viewBox="0 0 320 160" className="h-full w-full" aria-hidden="true">
                <rect x="0" y="0" width="320" height="160" fill="#080F1D" />
                <rect x="20" y="28" width="84" height="36" rx="6" fill="#10243C" stroke="#21C5E8" />
                <text x="32" y="50" fill="#F5F7FB" fontSize="9" fontFamily="JetBrains Mono">
                  URL INPUT
                </text>
                <line x1="104" y1="46" x2="132" y2="46" stroke="#21C5E8" strokeWidth="1.5" />
                <rect x="132" y="28" width="76" height="36" rx="6" fill="#10243C" stroke="#8066E8" />
                <text x="142" y="50" fill="#F5F7FB" fontSize="9" fontFamily="JetBrains Mono">
                  SSRF GUARD
                </text>
                <line x1="208" y1="46" x2="232" y2="46" stroke="#E45865" strokeWidth="1.5" />
                <rect x="232" y="28" width="68" height="36" rx="6" fill="#E45865" fillOpacity="0.18" stroke="#E45865" />
                <text x="242" y="50" fill="#FF8A95" fontSize="9" fontFamily="JetBrains Mono">
                  FLAGGED
                </text>
                <rect x="20" y="90" width="280" height="44" rx="6" fill="#10243C" stroke="#334155" />
                <text x="32" y="110" fill="#94A3B8" fontSize="8.5" fontFamily="JetBrains Mono">
                  DNS AGE: 3 DAYS • HOMOGRAPH SIMILARITY: HIGH
                </text>
                <text x="32" y="124" fill="#20B889" fontSize="8.5" fontFamily="JetBrains Mono">
                  PRIVATE IP RANGES: BLOCKED BEFORE FETCH
                </text>
              </svg>
            )}
          </div>
        </div>

        {/* Separated Risk vs Confidence Metrics */}
        <div className="flex flex-col justify-between gap-3 md:col-span-2">
          <div className="rounded-xl border border-slate-500/20 bg-[#080F1D]/90 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-400">Classification</span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                  current.riskTone,
                )}
              >
                <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
                {current.riskLabel}
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              <div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Risk Score</span>
                  <span className="font-mono font-semibold text-[#F5F7FB]">
                    {current.riskScore} / 100
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-[#E45865] transition-all duration-300"
                    style={{ width: `${current.riskScore}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Model Confidence</span>
                  <span className="font-mono font-semibold text-[#21C5E8]">
                    {current.confidencePct}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-[#21C5E8] transition-all duration-300"
                    style={{ width: `${current.confidencePct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {current.signals.map((sig) => (
              <div
                key={sig.name}
                className="rounded-lg border border-slate-500/15 bg-[#080F1D]/75 p-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#F5F7FB]">{sig.name}</span>
                  <span className="font-mono text-[10px] text-[#21C5E8]">{sig.weight}</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{sig.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-400/15 pt-3 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#20B889]" aria-hidden="true" />
          Illustrative UI specimen demonstrating TruthLens Trust Fusion separation of risk &amp; confidence.
        </span>
        <span className="font-mono text-slate-500">Phase 1 Architecture Preview</span>
      </div>
    </div>
  );
}
