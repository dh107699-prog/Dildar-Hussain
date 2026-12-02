import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../services/firebase';
import {
  createOrSyncUserProfile,
  getUserProfile,
  seedDefaultDepartmentsIfEmpty,
  subscribeComplaintsForRole,
  subscribeDepartments,
  subscribeNotifications,
  updateOwnUserProfile,
} from '../services/firestoreService';
import type {
  CampusDepartment,
  CampusNotification,
  CampusUser,
  Complaint,
} from '../types/campus';
import { DEFAULT_DEPARTMENTS } from '../constants/campus';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: CampusUser | null;
  authReady: boolean;
  loadingProfile: boolean;
  complaints: Complaint[];
  complaintsLoading: boolean;
  departments: CampusDepartment[];
  notifications: CampusNotification[];
  dataError: string | null;
  clearDataError: () => void;
  loginWithGoogle: () => Promise<CampusUser>;
  loginWithEmail: (email: string, password: string) => Promise<CampusUser>;
  registerStudentWithEmail: (params: {
    fullName: string;
    studentId: string;
    academicDepartment: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<CampusUser>;
  refreshProfile: () => Promise<void>;
  saveOwnProfile: (updates: {
    fullName: string;
    studentId: string;
    academicDepartment: string;
    phone: string;
  }) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthVerification: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CampusUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [complaintsLoading, setComplaintsLoading] = useState(false);
  const [departments, setDepartments] = useState<CampusDepartment[]>(DEFAULT_DEPARTMENTS);
  const [notifications, setNotifications] = useState<CampusNotification[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setComplaints([]);
        setNotifications([]);
        setAuthReady(true);
        setLoadingProfile(false);
        return;
      }

      setLoadingProfile(true);
      try {
        let userProfile = await getUserProfile(user.uid);
        if (!userProfile) {
          userProfile = await createOrSyncUserProfile({
            uid: user.uid,
            fullName: user.displayName || user.email?.split('@')[0] || 'Campus Member',
            email: user.email || '',
            emailVerified: user.emailVerified,
          });
        }
        setProfile(userProfile);

        if (userProfile.role === 'super_admin') {
          void seedDefaultDepartmentsIfEmpty().catch((err) => {
            console.warn('Department seeding skipped or deferred:', err);
          });
        }
      } catch (err) {
        setDataError(err instanceof Error ? err.message : 'Unable to load user profile.');
      } finally {
        setLoadingProfile(false);
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser || !profile) return;

    setComplaintsLoading(true);
    const unsubComplaints = subscribeComplaintsForRole({
      role: profile.role,
      uid: profile.uid,
      assignedDepartmentId: profile.assignedDepartmentId,
      onData: (items) => {
        setComplaints(items);
        setComplaintsLoading(false);
      },
      onError: (err) => {
        setComplaintsLoading(false);
        setDataError(err.message);
      },
    });

    const unsubDepartments = subscribeDepartments(
      (depts) => setDepartments(depts),
      (err) => setDataError(err.message)
    );

    const unsubNotifications = subscribeNotifications(
      profile.uid,
      (items) => setNotifications(items),
      (err) => setDataError(err.message)
    );

    return () => {
      unsubComplaints();
      unsubDepartments();
      unsubNotifications();
    };
  }, [authReady, firebaseUser, profile]);

  const loginWithGoogle = async (): Promise<CampusUser> => {
    const cred = await signInWithPopup(auth, googleProvider);
    const synced = await createOrSyncUserProfile({
      uid: cred.user.uid,
      fullName: cred.user.displayName || cred.user.email?.split('@')[0] || 'Campus User',
      email: cred.user.email || '',
      emailVerified: cred.user.emailVerified,
    });
    setProfile(synced);
    return synced;
  };

  const loginWithEmail = async (email: string, password: string): Promise<CampusUser> => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const synced = await createOrSyncUserProfile({
      uid: cred.user.uid,
      fullName: cred.user.displayName || cred.user.email?.split('@')[0] || 'Campus User',
      email: cred.user.email || email.trim(),
      emailVerified: cred.user.emailVerified,
    });
    setProfile(synced);
    return synced;
  };

  const registerStudentWithEmail = async (params: {
    fullName: string;
    studentId: string;
    academicDepartment: string;
    email: string;
    password: string;
    phone?: string;
  }): Promise<CampusUser> => {
    const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
    await updateProfile(cred.user, { displayName: params.fullName.trim() });
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Verification email dispatch is best-effort if rate-limited
    }
    const created = await createOrSyncUserProfile({
      uid: cred.user.uid,
      fullName: params.fullName,
      email: params.email,
      emailVerified: cred.user.emailVerified,
      studentId: params.studentId,
      academicDepartment: params.academicDepartment,
      phone: params.phone,
    });
    setProfile(created);
    return created;
  };

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    const latest = await getUserProfile(auth.currentUser.uid);
    if (latest) setProfile(latest);
  };

  const saveOwnProfile = async (updates: {
    fullName: string;
    studentId: string;
    academicDepartment: string;
    phone: string;
  }) => {
    if (!auth.currentUser) throw new Error('Not authenticated.');
    await updateOwnUserProfile(auth.currentUser.uid, updates);
    await refreshProfile();
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) throw new Error('Not signed in.');
    await sendEmailVerification(auth.currentUser);
  };

  const refreshAuthVerification = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    setFirebaseUser(auth.currentUser);
    return auth.currentUser.emailVerified;
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
    setComplaints([]);
    setNotifications([]);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        loadingProfile,
        complaints,
        complaintsLoading,
        departments,
        notifications,
        dataError,
        clearDataError: () => setDataError(null),
        loginWithGoogle,
        loginWithEmail,
        registerStudentWithEmail,
        refreshProfile,
        saveOwnProfile,
        resendVerificationEmail,
        refreshAuthVerification,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider.');
  return ctx;
}
