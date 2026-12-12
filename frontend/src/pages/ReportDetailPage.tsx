import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSearch,
  Info,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { truthlensApi } from '../lib/api';
import type { TrustReport } from '../types/truthlens';
import { InvestigationReportView } from '../components/reports/InvestigationReportView';
import { ILLUSTRATIVE_SPECIMEN_REPORT } from '../components/reports/SampleReportSpecimen';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';

function readTransientReport(id: string | undefined): TrustReport | null {
  if (!id) return null;
  try {
    const raw = sessionStorage.getItem(`truthlens_report_${id}`);
    return raw ? (JSON.parse(raw) as TrustReport) : null;
  } catch {
    return null;
  }
}

export function ReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { session } = useAuth();
  const stateReport = (location.state as { report?: TrustReport } | null)?.report ?? null;
  const cachedReport = stateReport ?? readTransientReport(id);

  const [feedbackSent, setFeedbackSent] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const reportQuery = useQuery({
    queryKey: ['report-detail', id, session?.user.id ?? 'anon'],
    queryFn: () => truthlensApi.getReport(id!, session!.access_token),
    enabled: Boolean(id && id !== 'specimen-demo' && session?.access_token && !cachedReport),
    retry: 0,
  });

  if (id === 'specimen-demo') {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="flex items-center justify-between">
          <Link
            to="/app/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-[#64748B] hover:text-[#172033]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to overview
          </Link>
          <h1 className="text-sm font-medium text-[#64748B]">Example Report</h1>
        </div>
        <InvestigationReportView report={ILLUSTRATIVE_SPECIMEN_REPORT} />
      </div>
    );
  }

  const report = cachedReport ?? reportQuery.data ?? null;

  const handleFeedback = async (helpful: boolean) => {
    if (!report || !session?.access_token) return;
    setFeedbackError(null);
    try {
      await truthlensApi.submitFeedback(
        {
          scan_id: report.scan_id,
          verdict_helpful: helpful,
        },
        session.access_token,
      );
      setFeedbackSent(helpful ? 'Marked as helpful.' : 'Marked for review.');
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Unable to save feedback right now.',
      );
    }
  };

  if (reportQuery.isLoading && !report) {
    return (
      <div className="mx-auto max-w-4xl py-12 text-center text-sm text-[#64748B]">
        Loading investigation report...
      </div>
    );
  }

  if (!report) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState
          icon={FileSearch}
          title={`Report '${id ?? 'unknown'}' not found`}
          description="This report could not be loaded from your saved history."
          action={
            <div className="flex gap-2">
              <Link to="/app/analyze">
                <Button variant="primary" size="sm">
                  New Analysis
                </Button>
              </Link>
              <Link to="/app/reports/specimen-demo">
                <Button variant="secondary" size="sm">
                  View example report
                </Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const handleDownloadJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `truthlens-report-${report.scan_id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/app/history"
          className="inline-flex items-center gap-1.5 text-xs text-[#64748B] hover:text-[#172033]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to history
        </Link>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={handleDownloadJson}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download report
          </Button>
          <Link to="/app/analyze" className="text-xs font-medium text-[#2563EB] hover:underline">
            Run another analysis
          </Link>
        </div>
      </div>

      {report.persistence_note ? (
        <div className="flex items-start gap-2 rounded-lg border border-[#2563EB]/25 bg-[#2563EB]/5 px-4 py-2.5 text-xs text-[#172033]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
          <span>{report.persistence_note}</span>
        </div>
      ) : null}

      <InvestigationReportView report={report} />

      {report.persisted && session?.access_token ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <span className="text-xs font-medium text-[#64748B]">
            Was this investigation report accurate and helpful?
          </span>
          {feedbackSent ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A34A]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {feedbackSent}
            </span>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => handleFeedback(true)}>
                <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                Helpful
              </Button>
              <Button variant="secondary" size="sm" onClick={() => handleFeedback(false)}>
                <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                Inaccurate
              </Button>
            </div>
          )}
          {feedbackError ? (
            <p className="w-full text-xs text-[#DC2626]">{feedbackError}</p>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}
