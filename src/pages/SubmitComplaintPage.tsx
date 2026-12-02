import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  ImagePlus,
  Send,
  Trash2,
} from 'lucide-react';
import {
  ACADEMIC_PROGRAMS,
  CATEGORY_DEFINITIONS,
  resolveDepartmentByCategory,
} from '../constants/campus';
import { useAuth } from '../context/AuthContext';
import { submitComplaint, uploadComplaintImage } from '../services/firestoreService';
import type { ComplaintCategory } from '../types/campus';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  FIELD_LIMITS,
  MAX_IMAGE_SIZE_BYTES,
  validateComplaintInput,
} from '../utils/validation';

export function SubmitComplaintPage({
  onSubmitted,
  onToast,
}: {
  onSubmitted: (complaintId: string) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}) {
  const { profile, firebaseUser } = useAuth();

  const [title, setTitle] = useState('');
  const [studentName, setStudentName] = useState(profile?.fullName || '');
  const [studentId, setStudentId] = useState(profile?.studentId || '');
  const [studentAcademicDept, setStudentAcademicDept] = useState(
    profile?.academicDepartment || ACADEMIC_PROGRAMS[0]
  );
  const [category, setCategory] = useState<ComplaintCategory>('Cafeteria');
  const [subCategory, setSubCategory] = useState(CATEGORY_DEFINITIONS[0].subCategories[0]);
  const [description, setDescription] = useState('');

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const selectedCategoryDef = useMemo(
    () => CATEGORY_DEFINITIONS.find((c) => c.category === category) || CATEGORY_DEFINITIONS[0],
    [category]
  );

  const autoAssigned = useMemo(() => resolveDepartmentByCategory(category), [category]);

  const handleCategoryChange = (nextCategory: ComplaintCategory) => {
    setCategory(nextCategory);
    const def = CATEGORY_DEFINITIONS.find((c) => c.category === nextCategory);
    if (def && def.subCategories.length > 0) {
      setSubCategory(def.subCategories[0]);
    }
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        image: 'Only JPG, PNG, or WebP images are permitted.',
      }));
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        image: 'Supporting image must be 5 MB or smaller.',
      }));
      return;
    }

    setFieldErrors((prev) => {
      const copy = { ...prev };
      delete copy.image;
      return copy;
    });
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setUploadProgress(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!profile || !firebaseUser) {
      setSubmitError('Please sign in to submit a complaint.');
      return;
    }
    if (!firebaseUser.emailVerified) {
      setSubmitError(
        'Please verify your email address before submitting a complaint (see verification banner above).'
      );
      return;
    }

    const errors = validateComplaintInput({
      title,
      studentName,
      studentId,
      studentAcademicDept,
      category,
      subCategory,
      description,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      let uploadedUrl = '';
      if (imageFile) {
        uploadedUrl = await uploadComplaintImage(imageFile, profile.uid, (pct) =>
          setUploadProgress(pct)
        );
      }

      const res = await submitComplaint({
        studentUid: profile.uid,
        studentName,
        studentId,
        studentAcademicDept,
        title,
        category,
        subCategory,
        description,
        imageUrl: uploadedUrl,
      });

      onToast(
        'success',
        `Complaint ${res.complaintCode} submitted and routed to ${autoAssigned.assignedDepartment}.`
      );
      onSubmitted(res.id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit complaint.';
      setSubmitError(msg);
      onToast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const todayDisplay = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="mb-6 pb-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Submit Campus Complaint
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Your complaint is automatically routed to the responsible department based on your
              selected category.
            </p>
          </div>
          <div className="text-xs text-slate-500 shrink-0">
            <span>Submission Date</span>
            <p className="font-medium text-slate-900 tabular-nums mt-0.5">{todayDisplay}</p>
          </div>
        </div>

        {submitError && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800">
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
          {/* Student Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="cmp-sname" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Student Name
              </label>
              <input
                id="cmp-sname"
                type="text"
                maxLength={FIELD_LIMITS.fullName.max}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              {fieldErrors.studentName && (
                <p className="text-xs text-red-700 mt-1">{fieldErrors.studentName}</p>
              )}
            </div>

            <div>
              <label htmlFor="cmp-sid" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Student ID
              </label>
              <input
                id="cmp-sid"
                type="text"
                maxLength={FIELD_LIMITS.studentId.max}
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              {fieldErrors.studentId && (
                <p className="text-xs text-red-700 mt-1">{fieldErrors.studentId}</p>
              )}
            </div>

            <div>
              <label htmlFor="cmp-sdept" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Academic Department
              </label>
              <select
                id="cmp-sdept"
                value={studentAcademicDept}
                onChange={(e) => setStudentAcademicDept(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {ACADEMIC_PROGRAMS.map((prog) => (
                  <option key={prog} value={prog}>
                    {prog}
                  </option>
                ))}
              </select>
              {fieldErrors.studentAcademicDept && (
                <p className="text-xs text-red-700 mt-1">{fieldErrors.studentAcademicDept}</p>
              )}
            </div>
          </div>

          {/* Category & Auto-Routing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cmp-cat" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Complaint Category
              </label>
              <select
                id="cmp-cat"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as ComplaintCategory)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {CATEGORY_DEFINITIONS.map((def) => (
                  <option key={def.category} value={def.category}>
                    {def.category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cmp-sub" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Specific Issue
              </label>
              <select
                id="cmp-sub"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {selectedCategoryDef.subCategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
              {fieldErrors.subCategory && (
                <p className="text-xs text-red-700 mt-1">{fieldErrors.subCategory}</p>
              )}
            </div>
          </div>

          {/* Automatic Routing Banner */}
          <div className="p-4 rounded-lg bg-blue-50/70 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Building2 className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-blue-900">
                  Automatic Department Assignment
                </p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {autoAssigned.assignedDepartment}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {selectedCategoryDef.location} · Target resolution within{' '}
                  {selectedCategoryDef.slaHours} hours
                </p>
              </div>
            </div>
            <div className="text-xs font-medium text-blue-800 flex items-center gap-1 shrink-0">
              <span>{category}</span>
              <ArrowRight className="w-3.5 h-3.5" />
              <span>{autoAssigned.assignedDepartment}</span>
            </div>
          </div>

          {/* Title & Description */}
          <div>
            <label htmlFor="cmp-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Complaint Title
            </label>
            <input
              id="cmp-title"
              type="text"
              maxLength={FIELD_LIMITS.title.max}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summarize the campus issue clearly (e.g., Lab 3 workstations failing to boot)"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
            {fieldErrors.title && (
              <p className="text-xs text-red-700 mt-1">{fieldErrors.title}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="cmp-desc" className="block text-xs font-semibold text-slate-700">
                Complaint Description
              </label>
              <span className="text-xs text-slate-400 tabular-nums">
                {description.length} / {FIELD_LIMITS.description.max}
              </span>
            </div>
            <textarea
              id="cmp-desc"
              rows={5}
              maxLength={FIELD_LIMITS.description.max}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide location, room number, date/time observed, and relevant details to help the department resolve this quickly..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
            {fieldErrors.description && (
              <p className="text-xs text-red-700 mt-1">{fieldErrors.description}</p>
            )}
          </div>

          {/* Supporting Image Upload with Preview */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Supporting Image (Optional · JPG, PNG, WebP up to 5 MB)
            </label>

            {!imagePreview ? (
              <label className="flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-xl p-6 bg-slate-50/60 hover:bg-slate-50 cursor-pointer transition-colors">
                <ImagePlus className="w-6 h-6 text-slate-400 mb-2" />
                <span className="text-sm font-medium text-slate-700">
                  Click to attach photo evidence
                </span>
                <span className="text-xs text-slate-500 mt-1">
                  Uploaded securely to Firebase Storage
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImagePick}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <img
                  src={imagePreview}
                  alt="Supporting evidence preview"
                  className="w-32 h-24 object-cover rounded-lg border border-slate-200 bg-white shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {imageFile?.name}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                    {imageFile ? `${(imageFile.size / 1024).toFixed(0)} KB` : ''}
                  </p>
                  {uploadProgress !== null && (
                    <div className="mt-2">
                      <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-700 transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-blue-700 mt-1 tabular-nums">
                        Uploading {uploadProgress}%
                      </p>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={clearImage}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            )}
            {fieldErrors.image && (
              <p className="text-xs text-red-700 mt-1">{fieldErrors.image}</p>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Submitting Complaint...' : 'Submit Complaint'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
