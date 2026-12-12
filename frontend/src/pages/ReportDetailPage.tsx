import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileSearch } from 'lucide-react';
import { InvestigationReportView } from '../components/reports/InvestigationReportView';
import { ILLUSTRATIVE_SPECIMEN_REPORT } from '../components/reports/SampleReportSpecimen';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

export function ReportDetailPage() {
  const { id } = useParams<{ id: string }>();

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

  return (
    <div className="mx-auto max-w-3xl">
      <EmptyState
        icon={FileSearch}
        title={`Report '${id ?? 'unknown'}' not found`}
        description="Saved reports will appear here after Phase 2 engines are connected."
        action={
          <Link to="/app/reports/specimen-demo">
            <Button variant="primary" size="sm">
              View example report
            </Button>
          </Link>
        }
      />
    </div>
  );
}
