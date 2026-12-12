import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
} from 'lucide-react';
import {
  cn,
  formatUtcTimestamp,
  RISK_LEVEL_META,
  SEVERITY_META,
} from '../../lib/utils';
import type { TrustReport } from '../../types/truthlens';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

interface InvestigationReportViewProps {
  report: TrustReport;
}

export function InvestigationReportView({ report }: InvestigationReportViewProps) {
  const [showTechnical, setShowTechnical] = useState(false);
  const riskMeta = RISK_LEVEL_META[report.risk_level];
  const confidencePct =
    report.model_confidence !== null ? Math.round(report.model_confidence * 100) : null;

  return (
    <article className="space-y-4">
      {report.is_illustrative_specimen ? (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#D97706]/25 bg-[#D97706]/5 px-4 py-2.5 text-xs text-[#92400E]">
          <span className="inline-flex items-center gap-2">
            <Info className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
            Example investigation report — demonstrates layout and evidence structure.
          </span>
          <span className="font-mono text-[11px] uppercase">Specimen</span>
        </div>
      ) : null}

      {/* Top Summary: Classification, Risk Score, Short Explanation, Recommended Action */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5EAF1] pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
              <span className="font-mono uppercase">{report.category}</span>
              <span>•</span>
              <span>{formatUtcTimestamp(report.generated_at)}</span>
            </div>
            <h2 className="mt-1.5 text-xl font-semibold text-[#172033]">{report.title}</h2>
          </div>

          <div className="flex items-center gap-3">
            <Badge className={cn('px-2.5 py-1 text-xs font-medium', riskMeta.badgeClass)}>
              {report.risk_level === 'low' ? (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ) : report.risk_level === 'inconclusive' ? (
                <ShieldQuestion className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {riskMeta.label}
            </Badge>
            <div className="text-right">
              <span className="block text-[11px] text-[#64748B]">Risk score</span>
              <span className="font-mono text-lg font-semibold text-[#172033]">
                {report.overall_risk_score !== null ? `${report.overall_risk_score} / 100` : 'N/A'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-12">
          <div className="md:col-span-7">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Summary
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#172033]">{report.summary}</p>
          </div>

          <div className="rounded-lg border border-[#E5EAF1] bg-[#F8FAFC] p-4 md:col-span-5">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#172033]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
              Recommended action
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-[#64748B]">
              {report.recommended_actions.map((step, idx) => (
                <li key={idx}>• {step}</li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      {/* Key Findings & Provenance */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#172033]">
            Key findings &amp; evidence ({report.evidence_items.length})
          </h3>
          <span className="rounded-md border border-[#E5EAF1] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#64748B]">
            Content provenance:{' '}
            <strong className="capitalize text-[#172033]">{report.provenance_status}</strong>
          </span>
        </div>

        <div className="divide-y divide-[#E5EAF1]">
          {report.evidence_items.map((item) => (
            <div key={item.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge className={cn('capitalize', SEVERITY_META[item.severity])}>
                    {item.severity}
                  </Badge>
                  <span className="text-sm font-medium text-[#172033]">{item.title}</span>
                </div>
                {item.region_or_timestamp ? (
                  <span className="font-mono text-xs text-[#64748B]">
                    {item.region_or_timestamp.coordinates ??
                      item.region_or_timestamp.timestamp_range}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{item.description}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Progressive Disclosure: Technical Details & Engine Results */}
      <Card className="overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTechnical((prev) => !prev)}
          aria-expanded={showTechnical}
          className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-medium text-[#172033] hover:bg-[#F8FAFC]"
        >
          <span>Technical details, model confidence &amp; engine results</span>
          {showTechnical ? (
            <ChevronUp className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
          )}
        </button>

        {showTechnical ? (
          <div className="space-y-5 border-t border-[#E5EAF1] bg-[#F8FAFC] p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-[#E5EAF1] bg-white p-4">
                <span className="text-xs font-medium text-[#64748B]">Model confidence</span>
                <p className="mt-1 font-mono text-lg font-semibold text-[#172033]">
                  {confidencePct !== null ? `${confidencePct}%` : 'Inconclusive'}
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Evidentiary certainty across completed engines — kept separate from risk score.
                </p>
              </div>
              <div className="rounded-lg border border-[#E5EAF1] bg-white p-4">
                <span className="text-xs font-medium text-[#64748B]">Fusion methodology</span>
                <p className="mt-1 font-mono text-sm font-medium text-[#172033]">
                  Trust Fusion v{report.fusion_version}
                </p>
                <p className="mt-1 text-xs text-[#64748B]">{report.explanation}</p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Engine results
              </h4>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {report.engine_results.map((engine) => (
                  <div
                    key={engine.engine_id}
                    className="rounded-lg border border-[#E5EAF1] bg-white p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#172033]">
                        {engine.engine_id}
                      </span>
                      <Badge className="border-[#E5EAF1] bg-[#F1F5F9] text-[#475569] capitalize">
                        {engine.status}
                      </Badge>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-[#64748B]">
                      {engine.model_name} (v{engine.engine_version})
                    </p>
                    <p className="mt-2 text-xs text-[#172033]">{engine.summary}</p>
                    <div className="mt-2 flex gap-4 font-mono text-[11px] text-[#64748B]">
                      <span>
                        Risk: {engine.risk_score !== null ? `${engine.risk_score}/100` : 'N/A'}
                      </span>
                      <span>
                        Confidence:{' '}
                        {engine.model_confidence !== null
                          ? `${Math.round(engine.model_confidence * 100)}%`
                          : 'N/A'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Analysis limitations
              </h4>
              <ul className="mt-1.5 space-y-1 text-xs text-[#64748B]">
                {report.limitations.map((lim, idx) => (
                  <li key={idx}>• {lim}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </Card>
    </article>
  );
}
