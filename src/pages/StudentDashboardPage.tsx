import React, { useMemo, useState } from 'react';
import { ArrowRight, FilePlus2, Search, UserCircle2 } from 'lucide-react';
import { ComplaintTable } from '../components/ComplaintTable';
import { StatusIndicator } from '../components/StatusIndicator';
import { useAuth } from '../context/AuthContext';
import type { AppPage } from '../types/campus';

export function StudentDashboardPage({
  onNavigate,
  onOpenComplaint,
}: {
  onNavigate: (page: AppPage) => void;
  onOpenComplaint: (complaintId: string) => void;
}) {
  const { profile, complaints, complaintsLoading } = useAuth();
  const [trackingQuery, setTrackingQuery] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);

  const stats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter((c) => c.status === 'Pending').length;
    const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
    const resolved = complaints.filter((c) => c.status === 'Resolved').length;
    return { total, pending, inProgress, resolved };
  }, [complaints]);

  const matchedByCode = useMemo(() => {
    const clean = trackingQuery.trim().toLowerCase();
    if (!clean) return null;
    return (
      complaints.find((c) => c.complaintCode.toLowerCase() === clean) ||
      complaints.find((c) => c.complaintCode.toLowerCase().includes(clean)) ||
      null
    );
  }, [complaints, trackingQuery]);

  const handleTrackingSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingQuery.trim()) {
      setLookupError('Enter a complaint tracking ID (e.g., CMP-2026-XXXXXX).');
      return;
    }
    if (!matchedByCode) {
      setLookupError(`No complaint found matching "${trackingQuery.trim()}".`);
      return;
    }
    setLookupError(null);
    onOpenComplaint(matchedByCode.id);
  };

  if (!profile) return null;

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-700">Student Service Portal</p>
          <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
            Welcome back, {profile.fullName}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Student ID <span className="font-mono text-slate-800">{profile.studentId}</span> ·{' '}
            {profile.academicDepartment || 'General Studies'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('submit-complaint')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Submit New Complaint</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Submitted</p>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Pending Review</p>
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
      </div>

      {/* Tracking Lookup & Profile Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display font-bold text-base text-slate-900">
            Track Complaint by ID
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Enter your unique tracking code to inspect status updates and department remarks.
          </p>

          <form onSubmit={handleTrackingSearch} className="mt-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={trackingQuery}
                onChange={(e) => {
                  setTrackingQuery(e.target.value);
                  setLookupError(null);
                }}
                placeholder="e.g. CMP-2026-AB12CD"
                className="w-full pl-10 pr-4 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Track Complaint
            </button>
          </form>

          {lookupError && <p className="text-xs text-red-700 mt-2">{lookupError}</p>}

          {matchedByCode && (
            <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-800">
                    {matchedByCode.complaintCode}
                  </span>
                  <StatusIndicator status={matchedByCode.status} />
                </div>
                <p className="text-sm font-medium text-slate-900 mt-1">{matchedByCode.title}</p>
                <p className="text-xs text-slate-500">{matchedByCode.assignedDepartment}</p>
              </div>
              <button
                type="button"
                onClick={() => onOpenComplaint(matchedByCode.id)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 shrink-0"
              >
                <span>Open Timeline</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <UserCircle2 className="w-5 h-5 text-blue-700" />
              <h3 className="font-display font-bold text-base text-slate-900">Student Profile</h3>
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Name</dt>
                <dd className="font-medium text-slate-900 text-right">{profile.fullName}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Student ID</dt>
                <dd className="font-mono font-medium text-slate-900">{profile.studentId}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Program</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {profile.academicDepartment || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium text-slate-900 truncate max-w-[180px]">
                  {profile.email}
                </dd>
              </div>
            </dl>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="mt-4 text-xs font-semibold text-blue-700 hover:text-blue-900 text-left"
          >
            Edit Profile Details →
          </button>
        </div>
      </div>

      {/* Recent Complaints */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-slate-900">Recent Complaints</h3>
          {complaints.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('my-complaints')}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              View All ({complaints.length})
            </button>
          )}
        </div>
        <ComplaintTable
          complaints={complaints.slice(0, 6)}
          loading={complaintsLoading}
          emptyTitle="No complaints submitted yet"
          emptyDescription="Submit your first campus issue and CampusConnect will automatically route it to the appropriate university department."
          emptyActionLabel="Submit First Complaint"
          onEmptyAction={() => onNavigate('submit-complaint')}
          onSelectComplaint={onOpenComplaint}
        />
      </div>
    </div>
  );
}
