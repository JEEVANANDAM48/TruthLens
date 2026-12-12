import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FileWarning,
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

interface InvestigationReportViewProps {
  report: TrustReport;
}

export function InvestigationReportView({ report }: InvestigationReportViewProps) {
  const riskMeta = RISK_LEVEL_META[report.risk_level];
  const confidencePct =
    report.model_confidence !== null ? Math.round(report.model_confidence * 100) : null;

  return (
    <article className="report-light-surface rounded-2xl border border-slate-200 shadow-panel overflow-hidden">
      {/* Specimen Disclosure Banner when viewing illustrative example */}
      {report.is_illustrative_specimen ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-xs text-amber-950">
          <span className="inline-flex items-center gap-2 font-medium">
            <Info className="h-4 w-4 text-amber-700" aria-hidden="true" />
            Illustrative Investigation Specimen — demonstrates the TruthLens report format and evidence structure.
          </span>
          <span className="font-mono text-[11px] text-amber-800">SPECIMEN DATA</span>
        </div>
      ) : null}

      {/* Report Header */}
      <header className="border-b border-slate-200 bg-white px-6 py-6 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-slate-500">
                Report #{report.scan_id}
              </span>
              <span className="text-slate-300">•</span>
              <span className="font-mono text-xs uppercase text-slate-600">{report.category}</span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-500">
                {formatUtcTimestamp(report.generated_at)}
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-[#080F1D] sm:text-2xl">
              {report.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge className={cn('px-3 py-1 text-xs font-semibold', riskMeta.lightBadge)}>
              {report.risk_level === 'low' ? (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ) : report.risk_level === 'inconclusive' ? (
                <ShieldQuestion className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {riskMeta.label}
            </Badge>
            <Badge className="border-slate-300 bg-slate-100 text-slate-700">
              Provenance: <strong className="ml-1 capitalize">{report.provenance_status}</strong>
            </Badge>
          </div>
        </div>

        {/* Separated Risk Score vs Model Confidence */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Overall Risk Score
              </span>
              <span className="font-mono text-2xl font-bold text-[#080F1D]">
                {report.overall_risk_score !== null ? `${report.overall_risk_score}/100` : 'N/A'}
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${report.overall_risk_score ?? 0}%`,
                  backgroundColor: riskMeta.accentHex,
                }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Measures estimated threat or manipulation severity from detected signals.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Model Confidence
              </span>
              <span className="font-mono text-2xl font-bold text-[#080F1D]">
                {confidencePct !== null ? `${confidencePct}%` : 'N/A'}
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#21C5E8] transition-all"
                style={{ width: `${confidencePct ?? 0}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Measures evidentiary certainty and engine coverage — kept strictly separate from risk.
            </p>
          </div>
        </div>
      </header>

      {/* Body */}
      <div className="space-y-6 px-6 py-6 sm:px-8">
        {/* Executive Explanation */}
        <section>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
            Explanation of Findings
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-800">{report.summary}</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{report.explanation}</p>
        </section>

        {/* Evidence Indicators */}
        <section>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
            Evidence Indicators ({report.evidence_items.length})
          </h3>
          <div className="mt-3 space-y-2.5">
            {report.evidence_items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge className={cn('uppercase text-[11px]', SEVERITY_META[item.severity])}>
                      {item.severity}
                    </Badge>
                    <span className="text-sm font-semibold text-[#080F1D]">{item.title}</span>
                  </div>
                  <span className="font-mono text-xs text-slate-500">{item.indicator_type}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{item.description}</p>
                {item.region_or_timestamp ? (
                  <p className="mt-2 font-mono text-xs text-[#10243C]">
                    Location / Span: {item.region_or_timestamp.label} —{' '}
                    {item.region_or_timestamp.coordinates ??
                      item.region_or_timestamp.timestamp_range}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </section>

        {/* Individual Engine Breakdown */}
        <section>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
            Individual Engine Results
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {report.engine_results.map((engine) => (
              <div
                key={engine.engine_id}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#080F1D]">
                      <Cpu className="h-4 w-4 text-[#8066E8]" aria-hidden="true" />
                      {engine.engine_id}
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {engine.model_name} (v{engine.engine_version})
                    </p>
                  </div>
                  <Badge className="border-slate-300 bg-slate-100 text-slate-700 capitalize">
                    {engine.status}
                  </Badge>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-slate-700">{engine.summary}</p>

                <div className="mt-3 flex flex-wrap gap-4 border-t border-slate-100 pt-2.5 font-mono text-xs text-slate-600">
                  <span>
                    Risk:{' '}
                    <strong className="text-[#080F1D]">
                      {engine.risk_score !== null ? `${engine.risk_score}/100` : 'N/A'}
                    </strong>
                  </span>
                  <span>
                    Confidence:{' '}
                    <strong className="text-[#080F1D]">
                      {engine.model_confidence !== null
                        ? `${Math.round(engine.model_confidence * 100)}%`
                        : 'N/A'}
                    </strong>
                  </span>
                  {engine.latency_ms !== null ? <span>{engine.latency_ms} ms</span> : null}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recommended Steps & Limitations */}
        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#080F1D]">
              <CheckCircle2 className="h-4 w-4 text-[#20B889]" aria-hidden="true" />
              Recommended Next Steps
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {report.recommended_actions.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#20B889]" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#080F1D]">
              <FileWarning className="h-4 w-4 text-[#E8A33C]" aria-hidden="true" />
              Analysis Limitations
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {report.limitations.map((lim, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <AlertTriangle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E8A33C]"
                    aria-hidden="true"
                  />
                  <span>{lim}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Footer Metadata */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 font-mono text-xs text-slate-500">
          <span>Trust Fusion Engine v{report.fusion_version}</span>
          <span>Generated {formatUtcTimestamp(report.generated_at)}</span>
        </footer>
      </div>
    </article>
  );
}
