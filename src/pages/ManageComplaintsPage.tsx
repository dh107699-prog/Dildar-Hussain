import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { ComplaintTable } from '../components/ComplaintTable';
import { CATEGORY_DEFINITIONS, COMPLAINT_STATUSES } from '../constants/campus';
import { useAuth } from '../context/AuthContext';
import type { ComplaintStatus } from '../types/campus';
import { getDateInputKey } from '../utils/validation';

export function ManageComplaintsPage({
  onOpenComplaint,
}: {
  onOpenComplaint: (complaintId: string) => void;
}) {
  const { profile, complaints, complaintsLoading } = useAuth();
  const isSuper = profile?.role === 'super_admin';

  const [searchTerm, setSearchTerm] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');
  const [dateFilter, setDateFilter] = useState('');

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return complaints.filter((item) => {
      if (q) {
        const matched =
          item.complaintCode.toLowerCase().includes(q) ||
          item.studentName.toLowerCase().includes(q) ||
          item.studentId.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q);
        if (!matched) return false;
      }
      if (deptFilter !== 'all' && item.assignedDepartmentId !== deptFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (dateFilter && getDateInputKey(item.submissionDate) !== dateFilter) return false;
      return true;
    });
  }, [complaints, searchTerm, deptFilter, categoryFilter, statusFilter, dateFilter]);

  const resetFilters = () => {
    setSearchTerm('');
    setDeptFilter('all');
    setCategoryFilter('all');
    setStatusFilter('all');
    setDateFilter('');
  };

  if (!profile) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Manage Complaints</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {isSuper
              ? 'Campus-wide complaint queue across all four university departments.'
              : 'Review assigned complaints, update status, and respond to students.'}
          </p>
        </div>
        <p className="text-xs font-mono text-slate-500 tabular-nums">
          Showing {filtered.length} of {complaints.length} records
        </p>
      </div>

      {/* Multi-field Search & Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search ID, student name, or title..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </div>

        {isSuper && (
          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
          >
            <option value="all">All Departments</option>
            {CATEGORY_DEFINITIONS.map((def) => (
              <option key={def.departmentId} value={def.departmentId}>
                {def.departmentName}
              </option>
            ))}
          </select>
        )}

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
          {(searchTerm ||
            deptFilter !== 'all' ||
            categoryFilter !== 'all' ||
            statusFilter !== 'all' ||
            dateFilter) && (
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
        complaints={filtered}
        loading={complaintsLoading}
        showStudentColumn
        emptyTitle="No complaints match these filters"
        emptyDescription="Adjust your search term, department, status, or submission date filter."
        emptyActionLabel="Reset Filters"
        onEmptyAction={resetFilters}
        onSelectComplaint={onOpenComplaint}
      />
    </div>
  );
}
