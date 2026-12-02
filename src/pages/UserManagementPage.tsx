import { useEffect, useMemo, useState } from 'react';
import { Building2, RefreshCw, Save, Search, Users } from 'lucide-react';
import { CATEGORY_DEFINITIONS, getDepartmentNameById } from '../constants/campus';
import { useAuth } from '../context/AuthContext';
import {
  seedDefaultDepartmentsIfEmpty,
  subscribeAllUsers,
  updateDepartmentDetails,
  updateUserRoleBySuperAdmin,
} from '../services/firestoreService';
import type {
  CampusDepartment,
  CampusUser,
  DepartmentId,
  UserAssignedDeptId,
  UserRole,
} from '../types/campus';
import { formatTimestamp } from '../utils/validation';

export function UserManagementPage({
  onToast,
}: {
  onToast: (type: 'success' | 'error', text: string) => void;
}) {
  const { profile, departments } = useAuth();
  const [activeTab, setActiveTab] = useState<'users' | 'departments'>('users');
  const [users, setUsers] = useState<CampusUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [savingUid, setSavingUid] = useState<string | null>(null);

  const [editingDept, setEditingDept] = useState<CampusDepartment | null>(null);
  const [savingDept, setSavingDept] = useState(false);

  useEffect(() => {
    if (profile?.role !== 'super_admin') return;
    setLoadingUsers(true);
    const unsub = subscribeAllUsers(
      (list) => {
        setUsers(list);
        setLoadingUsers(false);
      },
      (err) => {
        setLoadingUsers(false);
        onToast('error', err.message);
      }
    );
    return () => unsub();
  }, [profile, onToast]);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (q) {
        const matched =
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.studentId.toLowerCase().includes(q);
        if (!matched) return false;
      }
      return true;
    });
  }, [users, searchTerm, roleFilter]);

  const handleRoleUpdate = async (
    target: CampusUser,
    role: UserRole,
    deptId: UserAssignedDeptId
  ) => {
    setSavingUid(target.uid);
    try {
      await updateUserRoleBySuperAdmin(target.uid, role, deptId);
      onToast('success', `Updated permissions for ${target.fullName}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to update user role.');
    } finally {
      setSavingUid(null);
    }
  };

  const handleSaveDepartment = async () => {
    if (!editingDept) return;
    setSavingDept(true);
    try {
      await seedDefaultDepartmentsIfEmpty();
      await updateDepartmentDetails(editingDept.id, {
        name: editingDept.name,
        adminEmail: editingDept.adminEmail,
        location: editingDept.location,
        description: editingDept.description,
        slaHours: editingDept.slaHours,
      });
      onToast('success', `Updated ${editingDept.name} settings.`);
      setEditingDept(null);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save department.');
    } finally {
      setSavingDept(false);
    }
  };

  if (profile?.role !== 'super_admin') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <p className="text-sm text-slate-600">
          Super Administrator authorization is required to manage users and departments.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Users &amp; Department Management
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Monitor registered students, assign department administrators, and configure SLAs.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              activeTab === 'users'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Users ({users.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('departments')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              activeTab === 'departments'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Departments ({departments.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'users' ? (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search users by name, email, or student ID..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
            <select
              aria-label="Filter users by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="all">All Roles</option>
              <option value="student">Students</option>
              <option value="dept_admin">Department Admins</option>
              <option value="super_admin">Super Admins</option>
            </select>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {loadingUsers ? (
              <p className="p-8 text-sm text-slate-500 text-center">Loading users...</p>
            ) : filteredUsers.length === 0 ? (
              <p className="p-8 text-sm text-slate-500 text-center">No matching users found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Student ID / Program</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Assigned Department</th>
                      <th className="py-3 px-4">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredUsers.map((u) => {
                      const isSelf = u.uid === profile.uid;
                      return (
                        <tr key={u.uid} className="hover:bg-slate-50/60">
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-slate-900">{u.fullName}</p>
                            <p className="text-xs text-slate-500">{u.email}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-mono text-xs text-slate-800">
                              {u.studentId || '—'}
                            </p>
                            <p className="text-xs text-slate-500">
                              {u.academicDepartment || 'Administration'}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              aria-label={`Role for ${u.fullName}`}
                              disabled={isSelf || savingUid === u.uid}
                              value={u.role}
                              onChange={(e) => {
                                const nextRole = e.target.value as UserRole;
                                const nextDept: UserAssignedDeptId =
                                  nextRole === 'dept_admin'
                                    ? u.assignedDepartmentId === 'none'
                                      ? 'cafeteria'
                                      : u.assignedDepartmentId
                                    : 'none';
                                void handleRoleUpdate(u, nextRole, nextDept);
                              }}
                              className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white disabled:opacity-60"
                            >
                              <option value="student">Student</option>
                              <option value="dept_admin">Department Admin</option>
                              <option value="super_admin">Super Admin</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4">
                            {u.role === 'dept_admin' ? (
                              <select
                                aria-label={`Department for ${u.fullName}`}
                                disabled={savingUid === u.uid}
                                value={u.assignedDepartmentId}
                                onChange={(e) =>
                                  void handleRoleUpdate(
                                    u,
                                    'dept_admin',
                                    e.target.value as DepartmentId
                                  )
                                }
                                className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white"
                              >
                                {CATEGORY_DEFINITIONS.map((def) => (
                                  <option key={def.departmentId} value={def.departmentId}>
                                    {def.departmentName}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="text-xs text-slate-500">
                                {u.role === 'super_admin'
                                  ? 'All Campus Departments'
                                  : getDepartmentNameById(u.assignedDepartmentId)}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {formatTimestamp(u.createdAt, false)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                void seedDefaultDepartmentsIfEmpty().then(() =>
                  onToast('success', 'Synchronized campus department records.')
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync Default Departments</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {departments.map((dept) => {
              const isEditing = editingDept?.id === dept.id;
              return (
                <div key={dept.id} className="bg-white border border-slate-200 rounded-xl p-6">
                  {isEditing && editingDept ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Department Name
                        </label>
                        <input
                          type="text"
                          value={editingDept.name}
                          onChange={(e) =>
                            setEditingDept({ ...editingDept, name: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Admin Email
                          </label>
                          <input
                            type="email"
                            value={editingDept.adminEmail}
                            onChange={(e) =>
                              setEditingDept({ ...editingDept, adminEmail: e.target.value })
                            }
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Target SLA (Hours)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={720}
                            value={editingDept.slaHours}
                            onChange={(e) =>
                              setEditingDept({
                                ...editingDept,
                                slaHours: Number(e.target.value) || 24,
                              })
                            }
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Office Location
                        </label>
                        <input
                          type="text"
                          value={editingDept.location}
                          onChange={(e) =>
                            setEditingDept({ ...editingDept, location: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Description
                        </label>
                        <textarea
                          rows={2}
                          value={editingDept.description}
                          onChange={(e) =>
                            setEditingDept({ ...editingDept, description: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setEditingDept(null)}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={savingDept}
                          onClick={() => void handleSaveDepartment()}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{savingDept ? 'Saving...' : 'Save Changes'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500">
                            {dept.categoryName} · {dept.slaHours}h SLA
                          </p>
                          <h3 className="font-display font-bold text-lg text-slate-900 mt-0.5">
                            {dept.name}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingDept(dept)}
                          className="text-xs font-semibold text-blue-700 hover:underline shrink-0"
                        >
                          Edit Desk
                        </button>
                      </div>
                      <p className="text-sm text-slate-600 mt-2">{dept.description}</p>
                      <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                        <p>
                          <strong>Admin Email:</strong>{' '}
                          <span className="font-mono text-slate-700">{dept.adminEmail}</span>
                        </p>
                        <p>
                          <strong>Location:</strong> {dept.location}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
