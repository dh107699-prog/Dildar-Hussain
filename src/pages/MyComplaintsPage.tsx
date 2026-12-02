import { useMemo, useState } from 'react';
import { FilePlus2, RotateCcw, Search } from 'lucide-react';
import { ComplaintTable } from '../components/ComplaintTable';
import { CATEGORY_DEFINITIONS, COMPLAINT_STATUSES } from '../constants/campus';
import { useAuth } from '../context/AuthContext';
import type { AppPage, ComplaintStatus } from '../types/campus';
import { getDateInputKey } from '../utils/validation';

export function MyComplaintsPage({
  onNavigate,
  onOpenComplaint,
}: {
  onNavigate: (page: AppPage) => void;
  onOpenComplaint: (complaintId: string) => void;
}) {
  const { complaints, complaintsLoading } = useAuth();

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');
  const [dateFilter, setDateFilter] = useState('');

  const filteredComplaints = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return complaints.filter((item) => {
      if (q) {
        const matchesQuery =
          item.complaintCode.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.assignedDepartment.toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (dateFilter && getDateInputKey(item.submissionDate) !== dateFilter) return false;
      return true;
    });
  }, [complaints, searchTerm, categoryFilter, statusFilter, dateFilter]);

  const resetFilters = () => {
    setSearchTerm('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setDateFilter('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">My Complaints</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Track status transitions, official responses, and submission history.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('submit-complaint')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>New Complaint</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by tracking ID or title..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
        >
          <option value="all">All Categories</option>
          {CATEGORY_DEFINITIONS.map((def) => (
            <option key={def.category} value={def.category}>
              {def.category}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ComplaintStatus | 'all')}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
        >
          <option value="all">All Statuses</option>
          {COMPLAINT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="Filter by submission date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
          {(searchTerm || categoryFilter !== 'all' || statusFilter !== 'all' || dateFilter) && (
            <button
              type="button"
              onClick={resetFilters}
              aria-label="Reset filters"
              className="p-2 text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <ComplaintTable
        complaints={filteredComplaints}
        loading={complaintsLoading}
        emptyTitle="No matching complaints"
        emptyDescription={
          complaints.length === 0
            ? 'You have not submitted any complaints yet.'
            : 'No complaints match your active search or filter criteria.'
        }
        emptyActionLabel={complaints.length === 0 ? 'Submit Complaint' : 'Clear Filters'}
        onEmptyAction={
          complaints.length === 0 ? () => onNavigate('submit-complaint') : resetFilters
        }
        onSelectComplaint={onOpenComplaint}
      />
    </div>
  );
}
