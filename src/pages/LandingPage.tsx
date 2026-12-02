import { ArrowRight, Building2, CheckCircle2, ClipboardCheck, GraduationCap, Shield } from 'lucide-react';
import { CATEGORY_DEFINITIONS } from '../constants/campus';
import { useAuth } from '../context/AuthContext';
import type { AppPage } from '../types/campus';

export function LandingPage({ onNavigate }: { onNavigate: (page: AppPage) => void }) {
  const { profile } = useAuth();

  const openPortal = () => {
    if (!profile) {
      onNavigate('login');
      return;
    }
    if (profile.role === 'super_admin') onNavigate('super-dashboard');
    else if (profile.role === 'dept_admin') onNavigate('dept-dashboard');
    else onNavigate('student-dashboard');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </span>
            <span>CampusConnect</span>
          </a>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            aria-label="Primary"
          >
            <a
              href="#departments"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Departments
            </a>
            <a
              href="#routing"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Routing
            </a>
            <a
              href="#portals"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Portals
            </a>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Student Signup
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={openPortal}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {profile ? 'Open Dashboard' : 'Sign In'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="border-b border-slate-200 bg-slate-50/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-semibold tracking-wide text-blue-700 mb-3">
                  University Complaint &amp; Feedback Operations
                </p>
                <h1
                  className="font-display font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
                >
                  Campus issues routed straight to the department that fixes them.
                </h1>
                <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  CampusConnect connects university students with Cafeteria, Library, Laboratory &amp;
                  IT, and Academic administrations through automated ticket routing, photo evidence,
                  and transparent resolution timelines.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={openPortal}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{profile ? 'Go to Workspace' : 'Submit or Track Complaint'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  {!profile && (
                    <button
                      type="button"
                      onClick={() => onNavigate('register')}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Register Student Account
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-200 bg-slate-200">
                  <img
                    src="/src/assets/images/hero_university_campus_1796204063686.jpg"
                    alt="Modern university campus quadrangle and academic buildings"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-6">
                    <p className="text-xs font-medium text-blue-200">
                      Central Student Services · Automated Routing
                    </p>
                    <p className="text-sm sm:text-base font-semibold text-white mt-1">
                      Every complaint receives a unique tracking ID and direct departmental ownership.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 4-Column Operational Summary Strip below Hero */}
            <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {CATEGORY_DEFINITIONS.map((dept, idx) => (
                <div key={dept.departmentId} className="space-y-1">
                  <p className="text-xs font-mono text-slate-400 tabular-nums">
                    0{idx + 1} · {dept.slaHours}h Target SLA
                  </p>
                  <p className="font-display font-semibold text-sm text-slate-900">
                    {dept.departmentName}
                  </p>
                  <p className="text-xs text-slate-500">{dept.location}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Departments & Predefined Categories */}
        <section id="departments" className="py-16 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold text-blue-700 mb-2">
                Service Desks &amp; Scope
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
                Four specialized university administrations
              </h2>
              <p className="mt-3 text-slate-600 text-base">
                Selecting a complaint category automatically dispatches your case to the responsible
                campus office without manual forwarding delays.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {CATEGORY_DEFINITIONS.map((dept) => (
                <article
                  key={dept.departmentId}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="h-52 bg-slate-100 overflow-hidden border-b border-slate-200">
                    <img
                      src={dept.imageSrc}
                      alt={dept.imageAlt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="text-xs text-slate-500 mb-2">
                      <span>{dept.category}</span>
                      <span aria-hidden="true" className="mx-1.5">
                        ·
                      </span>
                      <span className="tabular-nums">{dept.slaHours}h SLA</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      {dept.departmentName}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      {dept.description}
                    </p>
                    <ul className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                      {dept.subCategories.map((sub) => (
                        <li key={sub} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-700 shrink-0 mt-0.5" />
                          <span>{sub}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How Routing Works */}
        <section id="routing" className="py-16 lg:py-20 bg-slate-50 border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold text-blue-700 mb-2">
                Automated Resolution Workflow
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                From student submission to verified closure
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-mono text-blue-700 font-semibold mb-3">01. Submit</p>
                <h3 className="font-display font-bold text-lg text-slate-900">
                  Structured intake with evidence
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Students select a campus category, attach an optional photo from their device, and
                  receive an instant <span className="font-mono text-xs">CMP-YYYY-XXXXXX</span>{' '}
                  tracking code.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-mono text-blue-700 font-semibold mb-3">02. Route</p>
                <h3 className="font-display font-bold text-lg text-slate-900">
                  Role-isolated department queue
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Firestore security rules enforce that each department administrator only sees and
                  acts on complaints assigned to their office.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-mono text-blue-700 font-semibold mb-3">03. Resolve</p>
                <h3 className="font-display font-bold text-lg text-slate-900">
                  Timeline remarks &amp; analytics
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Every status update triggers an audit timeline entry, student notification, and live
                  Chart.js department performance metrics.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Role Portals */}
        <section id="portals" className="py-16 lg:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-slate-900">Student Portal</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Register with your university ID, submit complaints with supporting images, and
                    monitor administrator responses in real time.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(profile ? 'student-dashboard' : 'register')}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-900"
                >
                  <span>{profile ? 'Open Student Portal' : 'Create Student Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-slate-900">
                    Department Administration
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Dedicated dashboards for Cafeteria, Library, Lab/IT, and Academic offices to
                    update statuses and issue formal responses.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(profile ? 'dept-dashboard' : 'login')}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-900"
                >
                  <span>Department Admin Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
                    <Shield className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-slate-900">
                    Super Administrator
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Centralized oversight across all campus complaints, department SLA configurations,
                    user role assignments, and Chart.js reporting.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(profile?.role === 'super_admin' ? 'super-dashboard' : 'login')}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-900"
                >
                  <span>Super Admin Access</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ClipboardCheck className="w-4 h-4 text-blue-700" />
            <span>CampusConnect</span>
            <span className="text-slate-400 font-normal">
              · Smart Campus Complaint &amp; Feedback Management System
            </span>
          </div>
          <div className="flex items-center gap-6 text-xs text-slate-500">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="hover:text-slate-900"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="hover:text-slate-900"
            >
              Register
            </button>
            <span>© {new Date().getFullYear()} CampusConnect</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
