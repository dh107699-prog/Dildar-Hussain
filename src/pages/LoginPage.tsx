import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  GraduationCap,
  Info,
  KeyRound,
  LogIn,
} from 'lucide-react';
import { PREDEFINED_ADMIN_DIRECTORY } from '../constants/campus';
import { useAuth } from '../context/AuthContext';
import type { AppPage, CampusUser } from '../types/campus';
import { isValidEmail } from '../utils/validation';

export function LoginPage({
  onNavigate,
  onSuccess,
}: {
  onNavigate: (page: AppPage) => void;
  onSuccess: (user: CampusUser) => void;
}) {
  const { loginWithGoogle, loginWithEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showProviderHelp, setShowProviderHelp] = useState(false);

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const user = await loginWithGoogle();
      onSuccess(user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setError(msg.includes('popup-closed') ? 'Sign-in popup was closed before completing.' : msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const user = await loginWithEmail(email, password);
      onSuccess(user);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setShowProviderHelp(true);
        setError(
          'Email/Password sign-in is not yet enabled in Firebase Authentication for this project. Enable it in Firebase Console or sign in immediately with Google below.'
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError('Invalid email or password. Please verify your credentials.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to sign in.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to CampusConnect Home
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Login Form Card */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-6">
              <span className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </span>
              <div>
                <h1 className="font-display text-xl font-bold text-slate-900">
                  Sign in to CampusConnect
                </h1>
                <p className="text-xs text-slate-500">
                  Student, Department Administrator &amp; Super Admin Portal
                </p>
              </div>
            </div>

            {/* Primary Verified Google Sign-In */}
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={googleLoading || loading}
              className="w-full flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>{googleLoading ? 'Signing in...' : 'Continue with Google (Instant Verified)'}</span>
            </button>

            <div className="my-6 flex items-center gap-3">
              <div className="flex-1 h-px bg-slate-200" />
              <span className="text-xs font-medium text-slate-400">Or sign in with email</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            {error && (
              <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p>{error}</p>
                  {showProviderHelp && (
                    <p className="text-red-700 font-medium">
                      Setup step: Open Firebase Console → Authentication → Sign-in method → Enable
                      Email/Password provider.
                    </p>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu or dept.admin@campusconnect.edu"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-3.5 py-2.5 pr-10 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
              </button>
            </form>

            <p className="mt-6 text-sm text-slate-600 text-center">
              New student at the university?{' '}
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="font-semibold text-blue-700 hover:underline"
              >
                Register Student Account
              </button>
            </p>
          </div>

          {/* Predefined Admin Directory & Role Guidance */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-3">
              <KeyRound className="w-4 h-4 text-blue-700" />
              <h2 className="font-display font-bold text-base text-slate-900">
                Administrator Accounts Directory
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Click any official administrator email below to fill the sign-in field. Super Admin
              uses verified Google Sign-In; departmental accounts must be provisioned in Firebase Auth
              with verified email status.
            </p>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {PREDEFINED_ADMIN_DIRECTORY.map((entry) => (
                <button
                  key={entry.email}
                  type="button"
                  onClick={() => setEmail(entry.email)}
                  className="w-full text-left px-3.5 py-3 hover:bg-slate-50 transition-colors flex flex-col gap-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">{entry.label}</span>
                    <span className="text-[11px] text-blue-700 font-medium">Fill email</span>
                  </div>
                  <span className="text-xs font-mono text-slate-600 truncate">{entry.email}</span>
                  <span className="text-[11px] text-slate-400">{entry.hint}</span>
                </button>
              ))}
            </div>

            <div className="mt-4 p-3 rounded-lg bg-blue-50/70 border border-blue-100 flex items-start gap-2 text-xs text-blue-900">
              <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
              <span>
                Super Admin can also promote any registered user to a Department Administrator role
                inside <strong>Users &amp; Departments</strong>.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
