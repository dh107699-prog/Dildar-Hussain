import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'dept_admin' | 'super_admin';

export type DepartmentId = 'cafeteria' | 'library' | 'lab_it' | 'academic';

export type UserAssignedDeptId = 'none' | DepartmentId;

export type ComplaintCategory =
  | 'Cafeteria'
  | 'Library'
  | 'Laboratories & IT Facilities'
  | 'Teaching & Academic Affairs';

export type AssignedDepartmentName =
  | 'Cafeteria Administration'
  | 'Library Administration'
  | 'Laboratory / IT Administration'
  | 'Teaching / Academic Administration';

export type ComplaintStatus = 'Pending' | 'In Progress' | 'Resolved' | 'Rejected';

export type ResponseActionType =
  | 'Submitted'
  | 'Status Update'
  | 'Admin Response'
  | 'Resolved'
  | 'Rejected';

export interface CampusUser {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  studentId: string;
  academicDepartment: string;
  assignedDepartmentId: UserAssignedDeptId;
  phone: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CampusDepartment {
  id: DepartmentId;
  name: string;
  categoryName: ComplaintCategory;
  adminEmail: string;
  location: string;
  description: string;
  slaHours: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Complaint {
  id: string;
  complaintCode: string;
  studentUid: string;
  studentName: string;
  studentId: string;
  studentAcademicDept: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  subCategory: string;
  assignedDepartmentId: DepartmentId;
  assignedDepartment: AssignedDepartmentName;
  imageUrl: string;
  status: ComplaintStatus;
  adminResponse: string;
  adminRemarks: string;
  handledByUid: string;
  handledByName: string;
  submissionDate: Timestamp | null;
  lastUpdatedDate: Timestamp | null;
}

export interface ComplaintResponse {
  id: string;
  complaintId: string;
  complaintCode: string;
  studentUid: string;
  assignedDepartmentId: DepartmentId;
  authorUid: string;
  authorName: string;
  authorRole: UserRole;
  actionType: ResponseActionType;
  previousStatus: string;
  newStatus: ComplaintStatus;
  message: string;
  remarks: string;
  createdAt: Timestamp | null;
}

export interface CampusNotification {
  id: string;
  recipientUid: string;
  complaintId: string;
  complaintCode: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: Timestamp | null;
}

export type AppPage =
  | 'landing'
  | 'login'
  | 'register'
  | 'student-dashboard'
  | 'submit-complaint'
  | 'my-complaints'
  | 'complaint-details'
  | 'dept-dashboard'
  | 'manage-complaints'
  | 'super-dashboard'
  | 'analytics'
  | 'user-management'
  | 'profile';
