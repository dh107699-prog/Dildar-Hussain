import { useMemo, useState } from 'react';
import { ArrowRight, Building2 } from 'lucide-react';
import { ComplaintTable } from '../components/ComplaintTable';
import { CATEGORY_DEFINITIONS, getDepartmentNameById } from '../constants/campus';
import { useAuth } from '../context/AuthContext';
import type { AppPage, DepartmentId } from '../types/campus';

export function DepartmentAdminDashboardPage({
  onNavigate,
  onOpenComplaint,
}: {
  onNavigate: (page: AppPage) => void;
  onOpenComplaint: (complaintId: string) => void;
}) {
  const { profile, complaints, complaintsLoading, departments } = useAuth();
  const isSuper = profile?.role === 'super_admin';

  const [selectedDeptId, setSelectedDeptId] = useState<DepartmentId>(
    profile?.assignedDepartmentId && profile.assignedDepartmentId !== 'none'
      ? profile.assignedDepartmentId
      : 'cafeteria'
  );
  const [queueTab, setQueueTab] = useState<'active' | 'handled' | 'all'>('active');

  const activeDeptId: DepartmentId = isSuper
    ? selectedDeptId
    : profile?.assignedDepartmentId && profile.assignedDepartmentId !== 'none'
      ? profile.assignedDepartmentId
      : 'cafeteria';

  const activeDeptInfo = useMemo(
    () => departments.find((d) => d.id === activeDeptId),
    [departments, activeDeptId]
  );

  const deptComplaints = useMemo(
    () => complaints.filter((c) => c.assignedDepartmentId === activeDeptId),
    [complaints, activeDeptId]
  );

  const stats = useMemo(() => {
    const total = deptComplaints.length;
    const pending = deptComplaints.filter((c) => c.status === 'Pending').length;
    const inProgress = deptComplaints.filter((c) => c.status === 'In Progress').length;
    const resolved = deptComplaints.filter((c) => c.status === 'Resolved').length;
    const rejected = deptComplaints.filter((c) => c.status === 'Rejected').length;
    return { total, pending, inProgress, resolved, rejected };
  }, [deptComplaints]);

  const displayedComplaints = useMemo(() => {
    if (queueTab === 'active') {
      return deptComplaints.filter((c) => c.status === 'Pending' || c.status === 'In Progress');
    }
    if (queueTab === 'handled') {
      return deptComplaints.filter((c) => c.status === 'Resolved' || c.status === 'Rejected');
    }
    return deptComplaints;
  }, [deptComplaints, queueTab]);

  if (!profile) return null;

  return (
    <div className="space-y-8">
      {/* Department Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            <span>Department Operations Desk</span>
          </p>
          <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
            {getDepartmentNameById(activeDeptId)}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {activeDeptInfo?.location || 'Campus Services'} · Target SLA{' '}
            <span className="tabular-nums font-medium">{activeDeptInfo?.slaHours || 24}h</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isSuper && (
            <select
              aria-label="Inspect department desk"
              value={activeDeptId}
              onChange={(e) => setSelectedDeptId(e.target.value as DepartmentId)}
              className="px-3.5 py-2 text-sm font-medium border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              {CATEGORY_DEFINITIONS.map((def) => (
                <option key={def.departmentId} value={def.departmentId}>
                  {def.departmentName}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => onNavigate('manage-complaints')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <span>Open Full Queue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Assigned</p>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Pending</p>
          <p className="font-display text-3xl font-bold text-amber-700 mt-2 tabular-nums">
            {stats.pending}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">In Progress</p>
          <p className="font-display text-3xl font-bold text-blue-700 mt-2 tabular-nums">
            {stats.inProgress}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Resolved</p>
          <p className="font-display text-3xl font-bold text-emerald-700 mt-2 tabular-nums">
            {stats.resolved}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 col-span-2 sm:col-span-1">
          <p className="text-xs font-medium text-slate-500">Rejected</p>
          <p className="font-display text-3xl font-bold text-red-700 mt-2 tabular-nums">
            {stats.rejected}
          </p>
        </div>
      </div>

      {/* Queue Tabs */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setQueueTab('active')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                queueTab === 'active'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active Queue ({stats.pending + stats.inProgress})
            </button>
            <button
              type="button"
              onClick={() => setQueueTab('handled')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                queueTab === 'handled'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Previously Handled ({stats.resolved + stats.rejected})
            </button>
            <button
              type="button"
              onClick={() => setQueueTab('all')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                queueTab === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({stats.total})
            </button>
          </div>
        </div>

        <ComplaintTable
          complaints={displayedComplaints}
          loading={complaintsLoading}
          showStudentColumn
          emptyTitle={
            queueTab === 'active'
              ? 'No pending complaints in this queue'
              : 'No department complaints recorded'
          }
          emptyDescription="Complaints submitted under this department's category automatically route here."
          onSelectComplaint={onOpenComplaint}
        />
      </div>
    </div>
  );
}
