import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Save,
  XCircle,
} from 'lucide-react';
import { StatusIndicator } from '../components/StatusIndicator';
import { CATEGORY_DEFINITIONS, COMPLAINT_STATUSES } from '../constants/campus';
import { useAuth } from '../context/AuthContext';
import {
  subscribeComplaintResponses,
  updateComplaintByAdmin,
} from '../services/firestoreService';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintResponse,
  ComplaintStatus,
} from '../types/campus';
import { FIELD_LIMITS, formatTimestamp } from '../utils/validation';

export function ComplaintDetailsPage({
  complaintId,
  onBack,
  onToast,
}: {
  complaintId: string;
  onBack: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}) {
  const { profile, complaints } = useAuth();
  const complaint: Complaint | undefined = complaints.find((c) => c.id === complaintId);

  const [responses, setResponses] = useState<ComplaintResponse[]>([]);
  const [loadingResponses, setLoadingResponses] = useState(true);
  const [imageLoadFailed, setImageLoadFailed] = useState(false);

  const [newStatus, setNewStatus] = useState<ComplaintStatus>('Pending');
  const [adminResponse, setAdminResponse] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [reassignedCategory, setReassignedCategory] = useState<ComplaintCategory>('Cafeteria');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!complaint) return;
    setNewStatus(complaint.status);
    setAdminResponse(complaint.adminResponse || '');
    setAdminRemarks(complaint.adminRemarks || '');
    setReassignedCategory(complaint.category);
    setImageLoadFailed(false);
  }, [complaint]);

  useEffect(() => {
    if (!complaint || !profile) return;
    setLoadingResponses(true);
    const unsub = subscribeComplaintResponses(
      complaint.id,
      complaint.studentUid,
      (items) => {
        setResponses(items);
        setLoadingResponses(false);
      },
      (err) => {
        setLoadingResponses(false);
        onToast('error', err.message);
      },
      profile.role,
      profile.assignedDepartmentId
    );
    return () => unsub();
  }, [complaint, profile, onToast]);

  if (!profile) return null;

  if (!complaint) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
        <h2 className="font-display font-bold text-lg text-slate-900">Complaint Not Found</h2>
        <p className="text-sm text-slate-600 mt-2">
          This complaint does not exist or belongs to another user or department.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to List
        </button>
      </div>
    );
  }

  const canAdminManage =
    profile.role === 'super_admin' ||
    (profile.role === 'dept_admin' &&
      profile.assignedDepartmentId === complaint.assignedDepartmentId);

  const isTerminalForDeptAdmin =
    profile.role === 'dept_admin' &&
    (complaint.status === 'Resolved' || complaint.status === 'Rejected');

  const handleAdminUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (
      (newStatus === 'Resolved' || newStatus === 'Rejected') &&
      adminResponse.trim().length < 5
    ) {
      setFormError(
        `Please enter an official response explaining why this complaint is marked ${newStatus}.`
      );
      return;
    }

    setSaving(true);
    try {
      await updateComplaintByAdmin({
        complaint,
        adminUid: profile.uid,
        adminName: profile.fullName,
        adminRole: profile.role === 'super_admin' ? 'super_admin' : 'dept_admin',
        newStatus,
        adminResponse,
        adminRemarks,
        reassignedCategory:
          profile.role === 'super_admin' ? reassignedCategory : undefined,
      });
      onToast(
        'success',
        `Updated ${complaint.complaintCode} to ${newStatus} and notified student.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save update.';
      setFormError(msg);
      onToast('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const stepIndex =
    complaint.status === 'Pending'
      ? 1
      : complaint.status === 'In Progress'
        ? 2
        : 3;

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Detail Column */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <p className="font-mono text-xs font-semibold text-blue-800">
                  {complaint.complaintCode}
                </p>
                <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
                  {complaint.title}
                </h2>
              </div>
              <StatusIndicator status={complaint.status} />
            </div>

            {/* Progress Stepper */}
            <div className="py-5 border-b border-slate-100 grid grid-cols-3 gap-3 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${stepIndex >= 1 ? 'text-blue-700' : 'text-slate-300'}`}
                />
                <div>
                  <p className="font-semibold text-slate-900">Submitted</p>
                  <p className="text-slate-500 tabular-nums">
                    {formatTimestamp(complaint.submissionDate, false)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Clock
                  className={`w-4 h-4 shrink-0 ${
                    stepIndex >= 2 ? 'text-blue-700' : 'text-slate-300'
                  }`}
                />
                <div>
                  <p className="font-semibold text-slate-900">In Progress</p>
                  <p className="text-slate-500">Department Review</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {complaint.status === 'Rejected' ? (
                  <XCircle className="w-4 h-4 shrink-0 text-red-700" />
                ) : (
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      complaint.status === 'Resolved' ? 'text-emerald-700' : 'text-slate-300'
                    }`}
                  />
                )}
                <div>
                  <p className="font-semibold text-slate-900">
                    {complaint.status === 'Rejected' ? 'Rejected' : 'Resolved'}
                  </p>
                  <p className="text-slate-500">Final Outcome</p>
                </div>
              </div>
            </div>

            <div className="pt-5 space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1.5">
                  Complaint Description
                </h3>
                <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {complaint.description}
                </p>
              </div>

              {complaint.imageUrl && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 mb-2">
                    Supporting Evidence
                  </h3>
                  {!imageLoadFailed ? (
                    <img
                      src={complaint.imageUrl}
                      alt={`Supporting photo for ${complaint.complaintCode}`}
                      referrerPolicy="no-referrer"
                      onError={() => setImageLoadFailed(true)}
                      className="max-h-80 rounded-lg border border-slate-200 object-contain bg-slate-50"
                    />
                  ) : (
                    <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 flex items-center gap-2 text-xs text-slate-500">
                      <ImageIcon className="w-4 h-4" />
                      <span>Supporting image could not be loaded.</span>
                    </div>
                  )}
                </div>
              )}

              {/* Latest Official Admin Response */}
              {(complaint.adminResponse || complaint.adminRemarks) && (
                <div className="mt-4 p-4 rounded-lg bg-blue-50/60 border border-blue-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-blue-900 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Official Department Response
                    </span>
                    {complaint.handledByName && (
                      <span className="text-xs text-slate-600">
                        Handled by {complaint.handledByName}
                      </span>
                    )}
                  </div>
                  {complaint.adminResponse && (
                    <p className="text-sm text-slate-900 leading-relaxed">
                      {complaint.adminResponse}
                    </p>
                  )}
                  {complaint.adminRemarks && (
                    <p className="text-xs text-slate-600 pt-1 border-t border-blue-100">
                      <strong>Remarks:</strong> {complaint.adminRemarks}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Chronological Timeline from /responses collection */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display font-bold text-base text-slate-900 mb-4">
              Complaint Activity Timeline
            </h3>
            {loadingResponses ? (
              <p className="text-sm text-slate-500">Loading timeline...</p>
            ) : responses.length === 0 ? (
              <p className="text-sm text-slate-500">
                Complaint logged on {formatTimestamp(complaint.submissionDate)}.
              </p>
            ) : (
              <ol className="space-y-4">
                {responses.map((entry) => (
                  <li
                    key={entry.id}
                    className="pb-4 border-b border-slate-100 last:border-b-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-slate-900">
                        <span>{entry.actionType}</span>
                        <span className="text-slate-400 mx-1.5">·</span>
                        <span className="text-slate-600 font-normal">
                          {entry.authorName} ({entry.authorRole.replace('_', ' ')})
                        </span>
                      </div>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {formatTimestamp(entry.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 mt-1">{entry.message}</p>
                    {entry.remarks && (
                      <p className="text-xs text-slate-500 mt-1">Remarks: {entry.remarks}</p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Right Column: Metadata + Admin Action Form */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display font-bold text-sm text-slate-900 mb-4">
              Routing &amp; Metadata
            </h3>
            <dl className="space-y-3 text-xs">
              <div>
                <dt className="text-slate-500">Assigned Department</dt>
                <dd className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                  <span>{complaint.assignedDepartment}</span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Category &amp; Issue</dt>
                <dd className="text-slate-900 mt-0.5">
                  {complaint.category} · {complaint.subCategory}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Submitted By</dt>
                <dd className="text-slate-900 mt-0.5">
                  {complaint.studentName}{' '}
                  <span className="font-mono text-slate-600">({complaint.studentId})</span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Student Academic Dept</dt>
                <dd className="text-slate-900 mt-0.5">{complaint.studentAcademicDept}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Submitted On</dt>
                <dd className="text-slate-900 tabular-nums mt-0.5">
                  {formatTimestamp(complaint.submissionDate)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Last Updated</dt>
                <dd className="text-slate-900 tabular-nums mt-0.5">
                  {formatTimestamp(complaint.lastUpdatedDate)}
                </dd>
              </div>
            </dl>
          </div>

          {canAdminManage && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display font-bold text-base text-slate-900 mb-1">
                Administrator Resolution
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Updates are saved to Firestore and notify the student immediately.
              </p>

              {isTerminalForDeptAdmin ? (
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-700">
                  <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  <span>
                    This complaint has reached a final state (<strong>{complaint.status}</strong>).
                    Only Super Administrators can reopen or modify closed cases.
                  </span>
                </div>
              ) : (
                <form onSubmit={(e) => void handleAdminUpdate(e)} className="space-y-4">
                  {formError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-800">
                      <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="adm-status"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Complaint Status
                    </label>
                    <select
                      id="adm-status"
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as ComplaintStatus)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                    >
                      {COMPLAINT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {profile.role === 'super_admin' && (
                    <div>
                      <label
                        htmlFor="adm-reassign"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Reassign Category / Department
                      </label>
                      <select
                        id="adm-reassign"
                        value={reassignedCategory}
                        onChange={(e) =>
                          setReassignedCategory(e.target.value as ComplaintCategory)
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                      >
                        {CATEGORY_DEFINITIONS.map((def) => (
                          <option key={def.category} value={def.category}>
                            {def.category} → {def.departmentName}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="adm-response"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Official Response to Student
                    </label>
                    <textarea
                      id="adm-response"
                      rows={4}
                      maxLength={FIELD_LIMITS.adminResponse.max}
                      value={adminResponse}
                      onChange={(e) => setAdminResponse(e.target.value)}
                      placeholder="Write the official update or resolution details for the student..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="adm-remarks"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Remarks / Rejection Reason
                    </label>
                    <textarea
                      id="adm-remarks"
                      rows={2}
                      maxLength={FIELD_LIMITS.adminRemarks.max}
                      value={adminRemarks}
                      onChange={(e) => setAdminRemarks(e.target.value)}
                      placeholder="Optional internal action taken or rejection justification"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Saving Update...' : 'Save Status & Response'}</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
