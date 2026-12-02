# CampusConnect Security Specification & Red Team Spec

## 1. Data Invariants
1. **Identity Integrity**: A user document `/users/{userId}` can only be created by `request.auth.uid == userId`, and non-super-admins cannot self-assign `role: 'super_admin'` or `role: 'dept_admin'`.
2. **Automatic Routing Integrity**: Every complaint created in `/complaints/{complaintId}` must start with `status: 'Pending'`, `studentUid == request.auth.uid`, and `assignedDepartmentId` / `assignedDepartment` strictly matching the selected `category`.
3. **Department Isolation**: Department administrators can only read and update complaints where `assignedDepartmentId` matches their own verified department, and cannot modify immutable student submission fields.
4. **PII Isolation**: `/users/{userId}` contains personal emails and student IDs; `get` and `list` are restricted strictly to the profile owner or Super Admin.
5. **Terminal State Locking**: Once a complaint reaches `Resolved` or `Rejected`, department administrators cannot alter it further; only Super Admin can override if needed.
6. **Temporal Integrity**: `createdAt`, `submissionDate`, `updatedAt`, and `lastUpdatedDate` must strictly equal `request.time`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Privilege Escalation on Create**: Student creates `/users/{uid}` with `role: 'super_admin'`.
2. **Self-Privilege Escalation on Update**: Student updates `/users/{uid}` changing `role` to `'dept_admin'`.
3. **Ghost / Shadow Field Injection**: Student creates `/complaints/{id}` with extra undocumented field `isPriorityOverride: true`.
4. **Cross-Student Snooping**: Student A attempts `get` or `list` on Student B's complaint.
5. **Cross-Department Admin Access**: Cafeteria Admin attempts to read or update a Library complaint.
6. **Unverified Email Spoofing**: Unverified user with spoofed email attempts admin read/write (`email_verified == false`).
7. **Status Shortcutting on Create**: Student submits a new complaint with `status: 'Resolved'`.
8. **Category-Department Mismatch**: Student submits `category: 'Cafeteria'` routed to `assignedDepartmentId: 'library'`.
9. **Immutable Field Tampering**: Department Admin updates `description` or `studentUid` on an assigned complaint.
10. **Terminal State Mutation**: Department Admin attempts to re-open a `'Resolved'` complaint.
11. **Resource Exhaustion / ID Poisoning**: Attacker writes a 500-character document ID or 5,000-character `title`.
12. **Orphaned Response Injection**: User creates a `/responses/{id}` pointing to a non-existent `complaintId` or forged `studentUid`.
