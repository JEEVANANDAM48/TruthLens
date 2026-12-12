import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { InvestigationReportView } from '../components/reports/InvestigationReportView';
import { ILLUSTRATIVE_SPECIMEN_REPORT } from '../components/reports/SampleReportSpecimen';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { FileSearch } from 'lucide-react';

export function ReportDetailPage() {
  const { id } = useParams<{ id: string }>();

  if (id === 'specimen-demo') {
    return (
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/app/dashboard"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Dashboard
          </Link>
          <span className="font-mono text-xs text-slate-400">Specimen Preview</span>
        </div>
        <InvestigationReportView report={ILLUSTRATIVE_SPECIMEN_REPORT} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <EmptyState
        icon={FileSearch}
        title={`Report '${id ?? 'unknown'}' not found`}
        description="Live investigation reports will populate here after Phase 2 engines are connected to Supabase persistence."
        action={
          <Link to="/app/reports/specimen-demo">
            <Button variant="primary" size="sm">
              Inspect Report Specimen
            </Button>
          </Link>
        }
      />
    </div>
  );
}
