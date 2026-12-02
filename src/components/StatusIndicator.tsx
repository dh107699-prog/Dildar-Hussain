import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';
import type { ComplaintStatus } from '../types/campus';

export function StatusIndicator({ status }: { status: ComplaintStatus }) {
  if (status === 'Pending') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-amber-200 bg-amber-50 text-amber-800 whitespace-nowrap shrink-0">
        <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
        <span>Pending</span>
      </span>
    );
  }
  if (status === 'In Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-blue-200 bg-blue-50 text-blue-800 whitespace-nowrap shrink-0">
        <Loader2 className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
        <span>In Progress</span>
      </span>
    );
  }
  if (status === 'Resolved') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
        <span>Resolved</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-red-200 bg-red-50 text-red-800 whitespace-nowrap shrink-0">
      <XCircle className="w-3.5 h-3.5 text-red-700 shrink-0" aria-hidden="true" />
      <span>Rejected</span>
    </span>
  );
}
