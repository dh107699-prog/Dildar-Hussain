import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  FilePlus2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MailCheck,
  Menu,
  ShieldCheck,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDepartmentNameById } from '../constants/campus';
import { markAllNotificationsRead, markNotificationRead } from '../services/firestoreService';
import type { AppPage } from '../types/campus';
import { formatTimestamp } from '../utils/validation';

interface NavItem {
  page: AppPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PAGE_LABELS: Record<AppPage, string> = {
  landing: 'Home',
  login: 'Sign In',
  register: 'Student Registration',
  'student-dashboard': 'Student Dashboard',
  'submit-complaint': 'Submit Complaint',
  'my-complaints': 'My Complaints',
  'complaint-details': 'Complaint Details',
  'dept-dashboard': 'Department Admin Dashboard',
  'manage-complaints': 'Manage Complaints',
  'super-dashboard': 'Super Admin Dashboard',
  analytics: 'Analytics & Reports',
  'user-management': 'Users & Departments',
  profile: 'Account Profile',
};

export function WorkspaceLayout({
  currentPage,
  onNavigate,
  onOpenComplaint,
  children,
}: {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  onOpenComplaint: (complaintId: string) => void;
  children: React.ReactNode;
}) {
  const {
    firebaseUser,
    profile,
    notifications,
    dataError,
    clearDataError,
    logout,
    resendVerificationEmail,
    refreshAuthVerification,
  } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [verifMsg, setVerifMsg] = useState<string | null>(null);

  if (!profile) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: NavItem[] =
    profile.role === 'super_admin'
      ? [
          { page: 'super-dashboard', label: 'Super Admin Overview', icon: ShieldCheck },
          { page: 'dept-dashboard', label: 'Department Desks', icon: Building2 },
          { page: 'manage-complaints', label: 'Manage Complaints', icon: ClipboardList },
          { page: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
          { page: 'user-management', label: 'Users & Departments', icon: Users },
          { page: 'profile', label: 'Profile', icon: UserCircle2 },
        ]
      : profile.role === 'dept_admin'
        ? [
            { page: 'dept-dashboard', label: 'Department Dashboard', icon: LayoutDashboard },
            { page: 'manage-complaints', label: 'Manage Complaints', icon: ClipboardList },
            { page: 'profile', label: 'Profile', icon: UserCircle2 },
          ]
        : [
            { page: 'student-dashboard', label: 'Student Dashboard', icon: LayoutDashboard },
            { page: 'submit-complaint', label: 'Submit Complaint', icon: FilePlus2 },
            { page: 'my-complaints', label: 'My Complaints', icon: ClipboardList },
            { page: 'profile', label: 'Profile', icon: UserCircle2 },
          ];

  const roleDescriptor =
    profile.role === 'super_admin'
      ? 'Super Administrator'
      : profile.role === 'dept_admin'
        ? getDepartmentNameById(profile.assignedDepartmentId)
        : `Student · ${profile.studentId || 'Pending ID'}`;

  const handleNavClick = (page: AppPage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const handleResendVerification = async () => {
    try {
      await resendVerificationEmail();
      setVerifMsg('Verification email sent. Check your inbox and click the link.');
    } catch (err) {
      setVerifMsg(err instanceof Error ? err.message : 'Unable to resend verification email.');
    }
  };

  const handleRefreshVerification = async () => {
    const verified = await refreshAuthVerification();
    setVerifMsg(
      verified
        ? 'Email verified! Full submission access is now active.'
        : 'Email is still pending verification. Please open the link in your inbox.'
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 h-16 flex items-center justify-between border-b border-slate-200">
        <button
          type="button"
          onClick={() => handleNavClick('landing')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-md"
        >
          <span className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4" />
          </span>
          <span className="font-display font-bold text-base tracking-tight text-slate-900 whitespace-nowrap">
            CampusConnect
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-4 border-b border-slate-100">
        <p className="text-sm font-semibold text-slate-900 truncate">{profile.fullName}</p>
        <p className="text-xs text-slate-500 truncate mt-0.5">{roleDescriptor}</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Workspace">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            currentPage === item.page ||
            (currentPage === 'complaint-details' &&
              (item.page === 'my-complaints' || item.page === 'manage-complaints'));
          return (
            <button
              key={item.page}
              type="button"
              onClick={() => handleNavClick(item.page)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-50 text-blue-800'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 space-y-1">
        {profile.role === 'student' && (
          <button
            type="button"
            onClick={() => handleNavClick('submit-complaint')}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap mb-2"
          >
            <FilePlus2 className="w-4 h-4" />
            New Complaint
          </button>
        )}
        <button
          type="button"
          onClick={() => void logout().then(() => onNavigate('landing'))}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">CampusConnect</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {PAGE_LABELS[currentPage]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            {/* Real Firestore Notifications Bell */}
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 text-[11px] font-semibold bg-blue-700 text-white rounded-full flex items-center justify-center tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-lg z-40 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">
                    Notifications ({unreadCount} unread)
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void markAllNotificationsRead(notifications)}
                      className="text-xs font-medium text-blue-700 hover:text-blue-900"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <p className="p-6 text-sm text-slate-500 text-center">
                      No notifications yet. Updates on your complaints appear here.
                    </p>
                  ) : (
                    notifications.slice(0, 12).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (!item.read) void markNotificationRead(item.id);
                          setNotifOpen(false);
                          if (item.complaintId) onOpenComplaint(item.complaintId);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                          item.read ? 'bg-white' : 'bg-blue-50/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900 truncate">
                            {item.title}
                          </span>
                          <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                            {formatTimestamp(item.createdAt, false)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2">{item.message}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <UserCircle2 className="w-4 h-4 text-slate-500" />
              <span className="max-w-[140px] truncate">{profile.fullName}</span>
            </button>
          </div>
        </header>

        {/* Email Verification Notice if unverified Email/Password user */}
        {firebaseUser && !firebaseUser.emailVerified && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-900">
              <MailCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <span>
                  Please verify your email address (<strong>{firebaseUser.email}</strong>) to submit
                  complaints and receive verified status.
                </span>
                {verifMsg && <p className="text-xs text-amber-800 mt-1 font-medium">{verifMsg}</p>}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleResendVerification()}
                className="px-3 py-1.5 text-xs font-medium text-amber-900 bg-white border border-amber-300 rounded-md hover:bg-amber-100 transition-colors whitespace-nowrap"
              >
                Resend Link
              </button>
              <button
                type="button"
                onClick={() => void handleRefreshVerification()}
                className="px-3 py-1.5 text-xs font-medium text-white bg-amber-700 hover:bg-amber-800 rounded-md transition-colors whitespace-nowrap"
              >
                Refresh Status
              </button>
            </div>
          </div>
        )}

        {/* Firestore Data Error Notice */}
        {dataError && (
          <div className="bg-red-50 border-b border-red-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-red-800">{dataError}</p>
            <button
              type="button"
              onClick={clearDataError}
              className="text-xs font-medium text-red-700 hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
