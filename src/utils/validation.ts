import type { ComplaintCategory } from '../types/campus';

// Verbatim constraints synchronized with firebase-blueprint.json
export const FIELD_LIMITS = {
  fullName: { min: 2, max: 80 },
  email: { min: 3, max: 120 },
  studentId: { min: 2, max: 32 },
  academicDepartment: { min: 2, max: 80 },
  phone: { max: 32 },
  title: { min: 4, max: 140 },
  description: { min: 10, max: 2000 },
  subCategory: { min: 2, max: 100 },
  adminResponse: { max: 1500 },
  adminRemarks: { max: 1000 },
  imageUrl: { max: 1000 },
  deptLocation: { max: 120 },
  deptDescription: { max: 300 },
} as const;

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && trimmed.length <= FIELD_LIMITS.email.max;
}

export function isSafeImageUrl(url: string): boolean {
  if (!url) return true;
  return url.startsWith('https://') && url.length <= FIELD_LIMITS.imageUrl.max;
}

export function generateComplaintCode(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const randomValues = new Uint32Array(6);
  crypto.getRandomValues(randomValues);
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[randomValues[i] % chars.length];
  }
  return `CMP-${year}-${suffix}`;
}

export function validateComplaintInput(input: {
  title: string;
  studentName: string;
  studentId: string;
  studentAcademicDept: string;
  category: ComplaintCategory | '';
  subCategory: string;
  description: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const studentName = input.studentName.trim();
  const studentId = input.studentId.trim();
  const studentAcademicDept = input.studentAcademicDept.trim();
  const description = input.description.trim();

  if (title.length < FIELD_LIMITS.title.min || title.length > FIELD_LIMITS.title.max) {
    errors.title = `Title must be between ${FIELD_LIMITS.title.min} and ${FIELD_LIMITS.title.max} characters.`;
  }
  if (
    studentName.length < FIELD_LIMITS.fullName.min ||
    studentName.length > FIELD_LIMITS.fullName.max
  ) {
    errors.studentName = `Student name must be between ${FIELD_LIMITS.fullName.min} and ${FIELD_LIMITS.fullName.max} characters.`;
  }
  if (
    studentId.length < FIELD_LIMITS.studentId.min ||
    studentId.length > FIELD_LIMITS.studentId.max
  ) {
    errors.studentId = `Student ID must be between ${FIELD_LIMITS.studentId.min} and ${FIELD_LIMITS.studentId.max} characters.`;
  }
  if (
    studentAcademicDept.length < FIELD_LIMITS.academicDepartment.min ||
    studentAcademicDept.length > FIELD_LIMITS.academicDepartment.max
  ) {
    errors.studentAcademicDept = 'Please select or enter your academic department.';
  }
  if (!input.category) {
    errors.category = 'Please select a complaint category.';
  }
  if (
    input.subCategory.trim().length < FIELD_LIMITS.subCategory.min ||
    input.subCategory.trim().length > FIELD_LIMITS.subCategory.max
  ) {
    errors.subCategory = 'Please select a specific issue sub-category.';
  }
  if (
    description.length < FIELD_LIMITS.description.min ||
    description.length > FIELD_LIMITS.description.max
  ) {
    errors.description = `Description must be between ${FIELD_LIMITS.description.min} and ${FIELD_LIMITS.description.max} characters.`;
  }
  return errors;
}

export function formatTimestamp(
  ts: { toDate?: () => Date } | Date | null | undefined,
  includeTime = true
): string {
  if (!ts) return 'Just now';
  const date = ts instanceof Date ? ts : typeof ts.toDate === 'function' ? ts.toDate() : null;
  if (!date) return 'Just now';
  if (includeTime) {
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getDateInputKey(ts: { toDate?: () => Date } | null | undefined): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  const d = ts.toDate();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
