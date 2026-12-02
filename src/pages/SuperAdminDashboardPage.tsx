import { useEffect, useMemo, useState } from 'react';
import { BarChart3, ArrowRight, Users } from 'lucide-react';
import { ComplaintTable } from '../components/ComplaintTable';
import { CATEGORY_DEFINITIONS } from '../constants/campus';
import { useAuth } from '../context/AuthContext';
import { subscribeAllUsers } from '../services/firestoreService';
import type { AppPage, CampusUser } from '../types/campus';

export function SuperAdminDashboardPage({
  onNavigate,
  onOpenComplaint,
}: {
  onNavigate: (page: AppPage) => void;
  onOpenComplaint: (complaintId: string) => void;
}) {
  const { profile, complaints, complaintsLoading } = useAuth();
  const [users, setUsers] = useState<CampusUser[]>([]);

  useEffect(() => {
    if (profile?.role !== 'super_admin') return;
    const unsub = subscribeAllUsers(
      (list) => setUsers(list),
      (err) => console.error('Users listener error:', err)
    );
    return () => unsub();
  }, [profile]);

  const totals = useMemo(() => {
    const totalStudents = users.filter((u) => u.role === 'student').length;
    const totalAdmins = users.filter((u) => u.role === 'dept_admin').length;
    const totalComplaints = complaints.length;
    const pending = complaints.filter((c) => c.status === 'Pending').length;
    const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
    const resolved = complaints.filter((c) => c.status === 'Resolved').length;
    const rejected = complaints.filter((c) => c.status === 'Rejected').length;
    return {
      totalStudents,
      totalAdmins,
      totalComplaints,
      pending,
      inProgress,
      resolved,
      rejected,
    };
  }, [users, complaints]);

  const deptStats = useMemo(() => {
    return CATEGORY_DEFINITIONS.map((def) => {
      const list = complaints.filter((c) => c.assignedDepartmentId === def.departmentId);
      const total = list.length;
      const pending = list.filter((c) => c.status === 'Pending').length;
      const inProgress = list.filter((c) => c.status === 'In Progress').length;
      const resolved = list.filter((c) => c.status === 'Resolved').length;
      const rejected = list.filter((c) => c.status === 'Rejected').length;
      const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
      return {
        id: def.departmentId,
        name: def.departmentName,
        total,
        pending,
        inProgress,
        resolved,
        rejected,
        resolutionRate,
      };
    });
  }, [complaints]);

  if (!profile) return null;

  return (
    <div className="space-y-8">
      {/* Executive Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-700">Central University Administration</p>
          <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
            Super Admin Command Overview
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Real-time metrics across all students, departmental desks, and campus complaints.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('user-management')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Users className="w-4 h-4" />
            <span>Users &amp; Departments</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <BarChart3 className="w-4 h-4" />
            <span>View Analytics</span>
          </button>
        </div>
      </div>

      {/* 6 System KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Students</p>
          <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {totals.totalStudents}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Complaints</p>
          <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {totals.totalComplaints}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Pending</p>
          <p className="font-display text-2xl sm:text-3xl font-bold text-amber-700 mt-2 tabular-nums">
            {totals.pending}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">In Progress</p>
          <p className="font-display text-2xl sm:text-3xl font-bold text-blue-700 mt-2 tabular-nums">
            {totals.inProgress}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Resolved</p>
          <p className="font-display text-2xl sm:text-3xl font-bold text-emerald-700 mt-2 tabular-nums">
            {totals.resolved}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Rejected</p>
          <p className="font-display text-2xl sm:text-3xl font-bold text-red-700 mt-2 tabular-nums">
            {totals.rejected}
          </p>
        </div>
      </div>

      {/* Department-Wise Performance Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-slate-900">
            Department-Wise Complaint Statistics
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('dept-dashboard')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
          >
            <span>Inspect Department Desks</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Department</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Pending</th>
                <th className="py-3 px-4 text-right">In Progress</th>
                <th className="py-3 px-4 text-right">Resolved</th>
                <th className="py-3 px-4 text-right">Rejected</th>
                <th className="py-3 px-6 text-right">Resolution Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {deptStats.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-6 font-medium text-slate-900">{row.name}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    {row.total}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-amber-700">
                    {row.pending}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-blue-700">
                    {row.inProgress}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                    {row.resolved}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-red-700">
                    {row.rejected}
                  </td>
                  <td className="py-3.5 px-6 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {row.resolutionRate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Campus Complaints */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-slate-900">
            Recent Campus Complaints
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('manage-complaints')}
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            Manage All ({complaints.length})
          </button>
        </div>
        <ComplaintTable
          complaints={complaints.slice(0, 8)}
          loading={complaintsLoading}
          showStudentColumn
          emptyTitle="No complaints submitted across campus yet"
          emptyDescription="Once students submit complaints, live activity and department routing metrics appear here."
          onSelectComplaint={onOpenComplaint}
        />
      </div>
    </div>
  );
}
