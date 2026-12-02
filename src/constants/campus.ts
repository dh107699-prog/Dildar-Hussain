import type {
  AssignedDepartmentName,
  CampusDepartment,
  ComplaintCategory,
  ComplaintStatus,
  DepartmentId,
} from '../types/campus';

export const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'dh107699@gmail.com';

export interface CategoryDefinition {
  category: ComplaintCategory;
  departmentId: DepartmentId;
  departmentName: AssignedDepartmentName;
  adminEmail: string;
  location: string;
  slaHours: number;
  imageSrc: string;
  imageAlt: string;
  description: string;
  subCategories: string[];
}

export const CATEGORY_DEFINITIONS: CategoryDefinition[] = [
  {
    category: 'Cafeteria',
    departmentId: 'cafeteria',
    departmentName: 'Cafeteria Administration',
    adminEmail: 'cafeteria.admin@campusconnect.edu',
    location: 'Student Union Ground Floor, Dining Wing',
    slaHours: 24,
    imageSrc: '/src/assets/images/dept_cafeteria_1796204064742.jpg',
    imageAlt: 'University campus cafeteria and student dining hall',
    description:
      'Oversees campus dining hygiene, meal pricing standards, menu variety, and cafeteria staff conduct.',
    subCategories: [
      'Poor food quality or hygiene',
      'High food prices',
      'Limited food variety',
      'Unprofessional staff behaviour',
    ],
  },
  {
    category: 'Library',
    departmentId: 'library',
    departmentName: 'Library Administration',
    adminEmail: 'library.admin@campusconnect.edu',
    location: 'Central Knowledge Commons, Block B',
    slaHours: 48,
    imageSrc: '/src/assets/images/dept_library_1796204064122.jpg',
    imageAlt: 'University library reading room and study tables',
    description:
      'Manages textbook availability, librarian desk schedules, reading room capacity, and operating hours.',
    subCategories: [
      'Insufficient or outdated books',
      'Librarian availability',
      'Library opening and closing hours',
      'Insufficient seating or study space',
    ],
  },
  {
    category: 'Laboratories & IT Facilities',
    departmentId: 'lab_it',
    departmentName: 'Laboratory / IT Administration',
    adminEmail: 'lab.admin@campusconnect.edu',
    location: 'Engineering & Computing Center, Floor 2',
    slaHours: 24,
    imageSrc: '/src/assets/images/dept_it_lab_1796204063952.jpg',
    imageAlt: 'University computer laboratory and IT workstations',
    description:
      'Maintains campus workstations, Wi-Fi and wired networking, classroom projectors, and licensed software.',
    subCategories: [
      'Non-functional computers',
      'Internet connectivity issues',
      'Projector problems',
      'Missing or unavailable software',
    ],
  },
  {
    category: 'Teaching & Academic Affairs',
    departmentId: 'academic',
    departmentName: 'Teaching / Academic Administration',
    adminEmail: 'academic.admin@campusconnect.edu',
    location: 'Academic Senate Building, Suite 304',
    slaHours: 48,
    imageSrc: '/src/assets/images/dept_lecture_hall_1796204064360.jpg',
    imageAlt: 'University lecture hall and academic seminar room',
    description:
      'Coordinates lecture punctuality, course material distribution, instructional clarity, and classroom conduct.',
    subCategories: [
      'Teachers arriving late',
      'Unavailability of lecture notes',
      'Inadequate explanation of course topics',
      'Classroom management issues',
    ],
  },
];

export const DEFAULT_DEPARTMENTS: Omit<CampusDepartment, 'createdAt' | 'updatedAt'>[] =
  CATEGORY_DEFINITIONS.map((item) => ({
    id: item.departmentId,
    name: item.departmentName,
    categoryName: item.category,
    adminEmail: item.adminEmail,
    location: item.location,
    description: item.description,
    slaHours: item.slaHours,
  }));

export const PREDEFINED_ADMIN_DIRECTORY: Array<{
  label: string;
  role: 'dept_admin' | 'super_admin';
  departmentId: DepartmentId | 'none';
  email: string;
  hint: string;
}> = [
  {
    label: 'Cafeteria Administration',
    role: 'dept_admin',
    departmentId: 'cafeteria',
    email: 'cafeteria.admin@campusconnect.edu',
    hint: 'Assigned exclusively to Cafeteria complaints',
  },
  {
    label: 'Library Administration',
    role: 'dept_admin',
    departmentId: 'library',
    email: 'library.admin@campusconnect.edu',
    hint: 'Assigned exclusively to Library complaints',
  },
  {
    label: 'Laboratory / IT Administration',
    role: 'dept_admin',
    departmentId: 'lab_it',
    email: 'lab.admin@campusconnect.edu',
    hint: 'Assigned exclusively to Lab & IT complaints',
  },
  {
    label: 'Teaching / Academic Administration',
    role: 'dept_admin',
    departmentId: 'academic',
    email: 'academic.admin@campusconnect.edu',
    hint: 'Assigned exclusively to Teaching & Academic complaints',
  },
  {
    label: 'Super Administrator',
    role: 'super_admin',
    departmentId: 'none',
    email: BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
    hint: 'Full campus-wide authority via verified Google Sign-In',
  },
];

export const ACADEMIC_PROGRAMS = [
  'Computer Science & Engineering',
  'Software Engineering',
  'Information Technology',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Business Administration',
  'Architecture & Design',
  'Biotechnology & Life Sciences',
  'Mathematics & Physics',
  'Economics & Social Sciences',
];

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Pending',
  'In Progress',
  'Resolved',
  'Rejected',
];

export function resolveDepartmentByCategory(category: ComplaintCategory): {
  assignedDepartmentId: DepartmentId;
  assignedDepartment: AssignedDepartmentName;
} {
  const match = CATEGORY_DEFINITIONS.find((d) => d.category === category);
  if (!match) {
    return {
      assignedDepartmentId: 'academic',
      assignedDepartment: 'Teaching / Academic Administration',
    };
  }
  return {
    assignedDepartmentId: match.departmentId,
    assignedDepartment: match.departmentName,
  };
}

export function getDepartmentNameById(deptId: string): string {
  const match = CATEGORY_DEFINITIONS.find((d) => d.departmentId === deptId);
  return match ? match.departmentName : 'Unassigned';
}
