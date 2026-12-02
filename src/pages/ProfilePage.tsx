import React, { useState } from 'react';
import { CheckCircle2, LogOut, Save, ShieldCheck } from 'lucide-react';
import { ACADEMIC_PROGRAMS, getDepartmentNameById } from '../constants/campus';
import { useAuth } from '../context/AuthContext';
import { FIELD_LIMITS } from '../utils/validation';

export function ProfilePage({
  onLogout,
  onToast,
}: {
  onLogout: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}) {
  const { profile, firebaseUser, saveOwnProfile, logout } = useAuth();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [studentId, setStudentId] = useState(profile?.studentId || '');
  const [academicDepartment, setAcademicDepartment] = useState(
    profile?.academicDepartment || ACADEMIC_PROGRAMS[0]
  );
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saving, setSaving] = useState(false);

  if (!profile) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < FIELD_LIMITS.fullName.min) {
      onToast('error', 'Full name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await saveOwnProfile({ fullName, studentId, academicDepartment, phone });
      onToast('success', 'Profile information updated.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    onLogout();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">Account Profile</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Manage your personal contact information and inspect your CampusConnect permissions.
            </p>
          </div>
          <div className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-blue-700" />
            <span>
              {profile.role === 'super_admin'
                ? 'Super Administrator'
                : profile.role === 'dept_admin'
                  ? `Dept Admin · ${getDepartmentNameById(profile.assignedDepartmentId)}`
                  : 'Verified Student Account'}
            </span>
          </div>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                maxLength={FIELD_LIMITS.fullName.max}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label htmlFor="prof-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <input
                  id="prof-email"
                  type="email"
                  disabled
                  value={profile.email}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 bg-slate-50 text-slate-500 rounded-lg"
                />
                {firebaseUser?.emailVerified && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-sid" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Student ID
              </label>
              <input
                id="prof-sid"
                type="text"
                maxLength={FIELD_LIMITS.studentId.max}
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="STU-2026-1042"
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label htmlFor="prof-dept" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Academic Department
              </label>
              <select
                id="prof-dept"
                value={academicDepartment}
                onChange={(e) => setAcademicDepartment(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {ACADEMIC_PROGRAMS.map((prog) => (
                  <option key={prog} value={prog}>
                    {prog}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Contact Phone
            </label>
            <input
              id="prof-phone"
              type="tel"
              maxLength={FIELD_LIMITS.phone.max}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 014 2210"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div className="pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
