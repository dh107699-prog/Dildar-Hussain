import { ArrowRight, FileSearch } from 'lucide-react';
import type { Complaint } from '../types/campus';
import { formatTimestamp } from '../utils/validation';
import { StatusIndicator } from './StatusIndicator';

export function ComplaintTable({
  complaints,
  loading,
  showStudentColumn = false,
  emptyTitle = 'No complaints found',
  emptyDescription = 'Complaints matching your active filters will appear here.',
  emptyActionLabel,
  onEmptyAction,
  onSelectComplaint,
}: {
  complaints: Complaint[];
  loading: boolean;
  showStudentColumn?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  onSelectComplaint: (complaintId: string) => void;
}) {
  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="divide-y divide-slate-100">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse">
              <div className="space-y-2 flex-1">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
              </div>
              <div className="h-6 bg-slate-100 rounded w-24" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (complaints.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <div className="w-11 h-11 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
          <FileSearch className="w-5 h-5" />
        </div>
        <h3 className="font-display font-semibold text-slate-900 text-base">{emptyTitle}</h3>
        <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{emptyDescription}</p>
        {emptyActionLabel && onEmptyAction && (
          <button
            type="button"
            onClick={onEmptyAction}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
          >
            <span>{emptyActionLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4 whitespace-nowrap">Tracking ID</th>
              <th className="py-3 px-4">Complaint</th>
              {showStudentColumn && <th className="py-3 px-4 whitespace-nowrap">Student</th>}
              <th className="py-3 px-4 whitespace-nowrap">Assigned Department</th>
              <th className="py-3 px-4 whitespace-nowrap">Status</th>
              <th className="py-3 px-4 whitespace-nowrap">Submitted</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {complaints.map((item) => (
              <tr
                key={item.id}
                onClick={() => onSelectComplaint(item.id)}
                className="hover:bg-slate-50/80 transition-colors cursor-pointer"
              >
                <td className="py-3.5 px-4 font-mono text-xs font-medium text-blue-800 tabular-nums whitespace-nowrap">
                  {item.complaintCode}
                </td>
                <td className="py-3.5 px-4 min-w-[220px]">
                  <p className="font-medium text-slate-900 line-clamp-1">{item.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                    {item.category} · {item.subCategory}
                  </p>
                </td>
                {showStudentColumn && (
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <p className="text-slate-900 font-medium">{item.studentName}</p>
                    <p className="text-xs font-mono text-slate-500 tabular-nums">
                      {item.studentId}
                    </p>
                  </td>
                )}
                <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                  {item.assignedDepartment}
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <StatusIndicator status={item.status} />
                </td>
                <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                  {formatTimestamp(item.submissionDate, false)}
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectComplaint(item.id);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
                  >
                    <span>Review</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
