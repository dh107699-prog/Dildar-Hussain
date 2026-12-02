import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import {
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  DEFAULT_DEPARTMENTS,
  PREDEFINED_ADMIN_DIRECTORY,
  resolveDepartmentByCategory,
} from '../constants/campus';
import type {
  CampusDepartment,
  CampusNotification,
  CampusUser,
  Complaint,
  ComplaintCategory,
  ComplaintResponse,
  ComplaintStatus,
  DepartmentId,
  ResponseActionType,
  UserAssignedDeptId,
  UserRole,
} from '../types/campus';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  FIELD_LIMITS,
  MAX_IMAGE_SIZE_BYTES,
  clampString,
  generateComplaintCode,
  isSafeImageUrl,
} from '../utils/validation';
import { db, handleFirestoreError, OperationType, storage } from './firebase';

export function resolveInitialRoleFromEmail(
  email: string | null | undefined,
  emailVerified: boolean
): { role: UserRole; assignedDepartmentId: UserAssignedDeptId } {
  const normalized = (email || '').trim().toLowerCase();
  if (emailVerified && normalized === BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase()) {
    return { role: 'super_admin', assignedDepartmentId: 'none' };
  }
  if (emailVerified) {
    const matchedDept = PREDEFINED_ADMIN_DIRECTORY.find(
      (item) => item.role === 'dept_admin' && item.email.toLowerCase() === normalized
    );
    if (matchedDept && matchedDept.departmentId !== 'none') {
      return { role: 'dept_admin', assignedDepartmentId: matchedDept.departmentId };
    }
  }
  return { role: 'student', assignedDepartmentId: 'none' };
}

export async function getUserProfile(uid: string): Promise<CampusUser | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as CampusUser;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrSyncUserProfile(params: {
  uid: string;
  fullName: string;
  email: string;
  emailVerified: boolean;
  studentId?: string;
  academicDepartment?: string;
  phone?: string;
}): Promise<CampusUser> {
  const path = `users/${params.uid}`;
  try {
    const userRef = doc(db, 'users', params.uid);
    const existingSnap = await getDoc(userRef);

    if (existingSnap.exists()) {
      return existingSnap.data() as CampusUser;
    }

    const { role, assignedDepartmentId } = resolveInitialRoleFromEmail(
      params.email,
      params.emailVerified
    );

    const payload = {
      uid: params.uid,
      fullName: clampString(params.fullName || 'Campus Member', FIELD_LIMITS.fullName.max),
      email: clampString(params.email, FIELD_LIMITS.email.max),
      role,
      studentId: clampString(
        params.studentId || (role === 'student' ? 'PENDING-ID' : ''),
        FIELD_LIMITS.studentId.max
      ),
      academicDepartment: clampString(
        params.academicDepartment || (role === 'student' ? 'General Studies' : ''),
        FIELD_LIMITS.academicDepartment.max
      ),
      assignedDepartmentId,
      phone: clampString(params.phone || '', FIELD_LIMITS.phone.max),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, payload);
    const createdSnap = await getDoc(userRef);
    return createdSnap.data() as CampusUser;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateOwnUserProfile(
  uid: string,
  updates: {
    fullName: string;
    studentId: string;
    academicDepartment: string;
    phone: string;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: clampString(updates.fullName, FIELD_LIMITS.fullName.max),
      studentId: clampString(updates.studentId, FIELD_LIMITS.studentId.max),
      academicDepartment: clampString(
        updates.academicDepartment,
        FIELD_LIMITS.academicDepartment.max
      ),
      phone: clampString(updates.phone, FIELD_LIMITS.phone.max),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserRoleBySuperAdmin(
  uid: string,
  role: UserRole,
  assignedDepartmentId: UserAssignedDeptId
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      role,
      assignedDepartmentId: role === 'dept_admin' ? assignedDepartmentId : 'none',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeAllUsers(
  onData: (users: CampusUser[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'users';
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as CampusUser));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

export async function seedDefaultDepartmentsIfEmpty(): Promise<void> {
  const path = 'departments';
  try {
    const existing = await getDocs(collection(db, 'departments'));
    if (!existing.empty) return;
    const batch = writeBatch(db);
    for (const dept of DEFAULT_DEPARTMENTS) {
      batch.set(doc(db, 'departments', dept.id), {
        ...dept,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeDepartments(
  onData: (departments: CampusDepartment[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'departments';
  return onSnapshot(
    collection(db, 'departments'),
    (snapshot) => {
      if (snapshot.empty) {
        onData(DEFAULT_DEPARTMENTS);
      } else {
        onData(snapshot.docs.map((d) => d.data() as CampusDepartment));
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

export async function updateDepartmentDetails(
  deptId: DepartmentId,
  updates: {
    name: string;
    adminEmail: string;
    location: string;
    description: string;
    slaHours: number;
  }
): Promise<void> {
  const path = `departments/${deptId}`;
  try {
    await updateDoc(doc(db, 'departments', deptId), {
      name: clampString(updates.name, 80),
      adminEmail: clampString(updates.adminEmail, FIELD_LIMITS.email.max),
      location: clampString(updates.location, FIELD_LIMITS.deptLocation.max),
      description: clampString(updates.description, FIELD_LIMITS.deptDescription.max),
      slaHours: Math.max(1, Math.min(720, Math.round(updates.slaHours))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function uploadComplaintImage(
  file: File,
  studentUid: string,
  onProgress?: (pct: number) => void
): Promise<string> {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
    throw new Error('Only JPG, PNG, or WebP images are supported.');
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  const safeExt = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
  const storageRef = ref(storage, `complaints/${studentUid}/${fileName}`);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, { contentType: file.type });
    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (error) => {
        reject(
          new Error(
            error.code === 'storage/unauthorized' || error.code === 'storage/unknown'
              ? 'Firebase Storage is not enabled or rules block upload. Enable Storage in Firebase Console or submit without an image.'
              : error.message
          )
        );
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function submitComplaint(params: {
  studentUid: string;
  studentName: string;
  studentId: string;
  studentAcademicDept: string;
  title: string;
  category: ComplaintCategory;
  subCategory: string;
  description: string;
  imageUrl: string;
}): Promise<{ id: string; complaintCode: string }> {
  const path = 'complaints';
  if (!isSafeImageUrl(params.imageUrl)) {
    throw new Error('Invalid image URL. Only HTTPS storage URLs are allowed.');
  }

  const { assignedDepartmentId, assignedDepartment } = resolveDepartmentByCategory(params.category);
  const complaintCode = generateComplaintCode();
  const complaintRef = doc(collection(db, 'complaints'));
  const responseRef = doc(collection(db, 'responses'));
  const notificationRef = doc(collection(db, 'notifications'));

  try {
    const batch = writeBatch(db);

    batch.set(complaintRef, {
      complaintCode,
      studentUid: params.studentUid,
      studentName: clampString(params.studentName, FIELD_LIMITS.fullName.max),
      studentId: clampString(params.studentId, FIELD_LIMITS.studentId.max),
      studentAcademicDept: clampString(
        params.studentAcademicDept,
        FIELD_LIMITS.academicDepartment.max
      ),
      title: clampString(params.title, FIELD_LIMITS.title.max),
      description: clampString(params.description, FIELD_LIMITS.description.max),
      category: params.category,
      subCategory: clampString(params.subCategory, FIELD_LIMITS.subCategory.max),
      assignedDepartmentId,
      assignedDepartment,
      imageUrl: clampString(params.imageUrl, FIELD_LIMITS.imageUrl.max),
      status: 'Pending',
      adminResponse: '',
      adminRemarks: '',
      handledByUid: '',
      handledByName: '',
      submissionDate: serverTimestamp(),
      lastUpdatedDate: serverTimestamp(),
    });

    batch.set(responseRef, {
      complaintId: complaintRef.id,
      complaintCode,
      studentUid: params.studentUid,
      assignedDepartmentId,
      authorUid: params.studentUid,
      authorName: clampString(params.studentName, FIELD_LIMITS.fullName.max),
      authorRole: 'student',
      actionType: 'Submitted',
      previousStatus: '',
      newStatus: 'Pending',
      message: `Complaint submitted and automatically routed to ${assignedDepartment}.`,
      remarks: clampString(params.subCategory, FIELD_LIMITS.adminRemarks.max),
      createdAt: serverTimestamp(),
    });

    batch.set(notificationRef, {
      recipientUid: params.studentUid,
      complaintId: complaintRef.id,
      complaintCode,
      title: `Complaint ${complaintCode} Received`,
      message: `Your report was routed to ${assignedDepartment} for review.`,
      read: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return { id: complaintRef.id, complaintCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateComplaintByAdmin(params: {
  complaint: Complaint;
  adminUid: string;
  adminName: string;
  adminRole: 'dept_admin' | 'super_admin';
  newStatus: ComplaintStatus;
  adminResponse: string;
  adminRemarks: string;
  reassignedCategory?: ComplaintCategory;
}): Promise<void> {
  const path = `complaints/${params.complaint.id}`;
  try {
    const batch = writeBatch(db);
    const complaintRef = doc(db, 'complaints', params.complaint.id);
    const responseRef = doc(collection(db, 'responses'));
    const notificationRef = doc(collection(db, 'notifications'));

    const updateData: Record<string, unknown> = {
      status: params.newStatus,
      adminResponse: clampString(params.adminResponse, FIELD_LIMITS.adminResponse.max),
      adminRemarks: clampString(params.adminRemarks, FIELD_LIMITS.adminRemarks.max),
      handledByUid: params.adminUid,
      handledByName: clampString(params.adminName, FIELD_LIMITS.fullName.max),
      lastUpdatedDate: serverTimestamp(),
    };

    let targetDeptId = params.complaint.assignedDepartmentId;
    if (
      params.adminRole === 'super_admin' &&
      params.reassignedCategory &&
      params.reassignedCategory !== params.complaint.category
    ) {
      const resolved = resolveDepartmentByCategory(params.reassignedCategory);
      updateData.category = params.reassignedCategory;
      updateData.assignedDepartmentId = resolved.assignedDepartmentId;
      updateData.assignedDepartment = resolved.assignedDepartment;
      targetDeptId = resolved.assignedDepartmentId;
    }

    batch.update(complaintRef, updateData);

    const actionType: ResponseActionType =
      params.newStatus === 'Resolved'
        ? 'Resolved'
        : params.newStatus === 'Rejected'
          ? 'Rejected'
          : params.newStatus !== params.complaint.status
            ? 'Status Update'
            : 'Admin Response';

    batch.set(responseRef, {
      complaintId: params.complaint.id,
      complaintCode: params.complaint.complaintCode,
      studentUid: params.complaint.studentUid,
      assignedDepartmentId: targetDeptId,
      authorUid: params.adminUid,
      authorName: clampString(params.adminName, FIELD_LIMITS.fullName.max),
      authorRole: params.adminRole,
      actionType,
      previousStatus: params.complaint.status,
      newStatus: params.newStatus,
      message: clampString(
        params.adminResponse || `Status updated to ${params.newStatus}.`,
        FIELD_LIMITS.adminResponse.max
      ),
      remarks: clampString(params.adminRemarks, FIELD_LIMITS.adminRemarks.max),
      createdAt: serverTimestamp(),
    });

    batch.set(notificationRef, {
      recipientUid: params.complaint.studentUid,
      complaintId: params.complaint.id,
      complaintCode: params.complaint.complaintCode,
      title: `${params.complaint.complaintCode} marked ${params.newStatus}`,
      message: clampString(
        params.adminResponse ||
          `Your complaint status was updated to ${params.newStatus} by ${params.adminName}.`,
        480
      ),
      read: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function toMillis(ts: { toMillis?: () => number } | null | undefined): number {
  if (!ts || typeof ts.toMillis !== 'function') return Date.now();
  return ts.toMillis();
}

export function subscribeComplaintsForRole(params: {
  role: UserRole;
  uid: string;
  assignedDepartmentId: UserAssignedDeptId;
  onData: (complaints: Complaint[]) => void;
  onError: (err: Error) => void;
}): Unsubscribe {
  const path = 'complaints';
  const baseRef = collection(db, 'complaints');

  const q =
    params.role === 'super_admin'
      ? query(baseRef, orderBy('submissionDate', 'desc'))
      : params.role === 'dept_admin' && params.assignedDepartmentId !== 'none'
        ? query(baseRef, where('assignedDepartmentId', '==', params.assignedDepartmentId))
        : query(baseRef, where('studentUid', '==', params.uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          ...(d.data() as Omit<Complaint, 'id'>),
          id: d.id,
        }))
        .sort((a, b) => toMillis(b.submissionDate) - toMillis(a.submissionDate));
      params.onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        params.onError(e as Error);
      }
    }
  );
}

export function subscribeComplaintResponses(
  complaintId: string,
  studentUid: string,
  onData: (responses: ComplaintResponse[]) => void,
  onError: (err: Error) => void,
  role?: UserRole,
  assignedDepartmentId?: UserAssignedDeptId
): Unsubscribe {
  const path = 'responses';
  const baseRef = collection(db, 'responses');

  const q =
    role === 'super_admin'
      ? query(baseRef, where('complaintId', '==', complaintId))
      : role === 'dept_admin' && assignedDepartmentId && assignedDepartmentId !== 'none'
        ? query(baseRef, where('assignedDepartmentId', '==', assignedDepartmentId))
        : query(baseRef, where('studentUid', '==', studentUid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          ...(d.data() as Omit<ComplaintResponse, 'id'>),
          id: d.id,
        }))
        .filter((r) => r.complaintId === complaintId)
        .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

export function subscribeNotifications(
  uid: string,
  onData: (items: CampusNotification[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'notifications';
  const q = query(collection(db, 'notifications'), where('recipientUid', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          ...(d.data() as Omit<CampusNotification, 'id'>),
          id: d.id,
        }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e as Error);
      }
    }
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(items: CampusNotification[]): Promise<void> {
  const unread = items.filter((n) => !n.read);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const item of unread) {
      batch.update(doc(db, 'notifications', item.id), { read: true });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}
