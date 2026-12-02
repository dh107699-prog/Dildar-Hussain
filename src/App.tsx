import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastBanner, type ToastMessage } from './components/ToastBanner';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ComplaintDetailsPage } from './pages/ComplaintDetailsPage';
import { DepartmentAdminDashboardPage } from './pages/DepartmentAdminDashboardPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { ManageComplaintsPage } from './pages/ManageComplaintsPage';
import { MyComplaintsPage } from './pages/MyComplaintsPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { SubmitComplaintPage } from './pages/SubmitComplaintPage';
import { SuperAdminDashboardPage } from './pages/SuperAdminDashboardPage';
import { UserManagementPage } from './pages/UserManagementPage';
import type { AppPage, CampusUser } from './types/campus';

function defaultHomeForUser(user: CampusUser): AppPage {
  if (user.role === 'super_admin') return 'super-dashboard';
  if (user.role === 'dept_admin') return 'dept-dashboard';
  return 'student-dashboard';
}

function CampusConnectRouter() {
  const { profile, authReady, loadingProfile } = useAuth();
  const [page, setPage] = useState<AppPage>('landing');
  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(null);
  const [previousListPage, setPreviousListPage] = useState<AppPage>('student-dashboard');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = `${Date.now()}`;
    setToast({ id, type, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 5000);
  }, []);

  // Role-based page guard
  useEffect(() => {
    if (!authReady || loadingProfile) return;

    const isPublicPage = page === 'landing' || page === 'login' || page === 'register';
    if (!profile) {
      if (!isPublicPage) setPage('login');
      return;
    }

    if (page === 'login' || page === 'register') {
      setPage(defaultHomeForUser(profile));
      return;
    }

    if (profile.role === 'student') {
      const allowed: AppPage[] = [
        'landing',
        'student-dashboard',
        'submit-complaint',
        'my-complaints',
        'complaint-details',
        'profile',
      ];
      if (!allowed.includes(page)) setPage('student-dashboard');
    } else if (profile.role === 'dept_admin') {
      const allowed: AppPage[] = [
        'landing',
        'dept-dashboard',
        'manage-complaints',
        'complaint-details',
        'profile',
      ];
      if (!allowed.includes(page)) setPage('dept-dashboard');
    }
  }, [authReady, loadingProfile, profile, page]);

  const handleOpenComplaint = useCallback(
    (complaintId: string) => {
      if (page !== 'complaint-details') {
        setPreviousListPage(page);
      }
      setSelectedComplaintId(complaintId);
      setPage('complaint-details');
    },
    [page]
  );

  if (!authReady || (loadingProfile && !profile && page !== 'landing')) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-5 text-sm text-slate-600">
          Initializing CampusConnect workspace...
        </div>
      </div>
    );
  }

  if (page === 'landing') {
    return (
      <>
        <LandingPage onNavigate={setPage} />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  if (page === 'login') {
    return (
      <>
        <LoginPage
          onNavigate={setPage}
          onSuccess={(user) => {
            showToast('success', `Signed in as ${user.fullName}.`);
            setPage(defaultHomeForUser(user));
          }}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  if (page === 'register') {
    return (
      <>
        <RegisterPage
          onNavigate={setPage}
          onSuccess={(user) => {
            showToast('success', `Welcome to CampusConnect, ${user.fullName}.`);
            setPage(defaultHomeForUser(user));
          }}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <>
      <WorkspaceLayout
        currentPage={page}
        onNavigate={setPage}
        onOpenComplaint={handleOpenComplaint}
      >
        {page === 'student-dashboard' && (
          <StudentDashboardPage
            onNavigate={setPage}
            onOpenComplaint={handleOpenComplaint}
          />
        )}
        {page === 'submit-complaint' && (
          <SubmitComplaintPage
            onSubmitted={(id) => {
              setPreviousListPage('my-complaints');
              setSelectedComplaintId(id);
              setPage('complaint-details');
            }}
            onToast={showToast}
          />
        )}
        {page === 'my-complaints' && (
          <MyComplaintsPage
            onNavigate={setPage}
            onOpenComplaint={handleOpenComplaint}
          />
        )}
        {page === 'complaint-details' && selectedComplaintId && (
          <ComplaintDetailsPage
            complaintId={selectedComplaintId}
            onBack={() =>
              setPage(
                previousListPage && previousListPage !== 'complaint-details'
                  ? previousListPage
                  : profile
                    ? defaultHomeForUser(profile)
                    : 'landing'
              )
            }
            onToast={showToast}
          />
        )}
        {page === 'dept-dashboard' && (
          <DepartmentAdminDashboardPage
            onNavigate={setPage}
            onOpenComplaint={handleOpenComplaint}
          />
        )}
        {page === 'manage-complaints' && (
          <ManageComplaintsPage onOpenComplaint={handleOpenComplaint} />
        )}
        {page === 'super-dashboard' && (
          <SuperAdminDashboardPage
            onNavigate={setPage}
            onOpenComplaint={handleOpenComplaint}
          />
        )}
        {page === 'analytics' && <AnalyticsPage />}
        {page === 'user-management' && <UserManagementPage onToast={showToast} />}
        {page === 'profile' && (
          <ProfilePage onLogout={() => setPage('landing')} onToast={showToast} />
        )}
      </WorkspaceLayout>
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CampusConnectRouter />
      </AuthProvider>
    </ErrorBoundary>
  );
}
