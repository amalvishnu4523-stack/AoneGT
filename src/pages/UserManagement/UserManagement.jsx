import { useState, useEffect, useCallback, useRef } from 'react';
import {
  HiOutlineUsers, HiOutlineUserAdd, HiOutlineShieldCheck,
  HiOutlineMail, HiOutlineSearch,
} from 'react-icons/hi';
import {
  MdOutlineEdit, MdOutlineCheck, MdOutlineClose,
  MdOutlinePersonOff, MdOutlinePersonAddAlt1, MdOutlineDeleteOutline
} from 'react-icons/md';
import { fetchUsersList, createUser, updateUser, deactivateUser, reactivateUser, deleteUser } from '../../services/userService';
import { fetchRoles, createRole, updateRole, fetchPermissions, fetchRoleDetails } from '../../services/roleService';
import { toast } from 'react-toastify';

// ── Helpers ───────────────────────────────────────────────────────────────────
const mapUser = (raw) => {
  const firstName = raw.first_name ?? '';
  const lastName = raw.last_name ?? '';
  const fullName = [firstName, lastName].filter(Boolean).join(' ') || raw.name || raw.email || '—';
  
  // Use role name from API dynamically if available, otherwise fallback
  const uiRole = raw.role?.name 
    ? raw.role.name 
    : raw.is_superuser ? 'Admin' : raw.is_staff ? 'Staff' : 'Employee';

  return {
    id: raw.user_id ?? raw.id ?? raw.pk,
    name: fullName,
    firstName,
    lastName,
    email: raw.email ?? '—',
    phone: raw.phone ?? '',
    role: uiRole,
    roleData: raw.role,
    isSuperuser: raw.is_superuser ?? false,
    isStaff: raw.is_staff ?? false,
    isActive: raw.is_active ?? raw.status === 'active',
    lastLogin: raw.last_login ?? null,
    joinedAt: raw.created_at ?? raw.date_joined ?? null,
    admin_mfa_enabled: raw.admin_mfa_enabled ?? false,
  };
};

function Spinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="w-5 h-5 border-2 border-[#2db465] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function EmptyState({ message = 'No users found.' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-[#76777d]">
      <HiOutlineUsers size={36} className="mb-3 opacity-30" />
      <p className="text-[13px]">{message}</p>
    </div>
  );
}

function RoleBadge({ role }) {
  const r = role?.toLowerCase();
  const styles =
    r === 'admin' ? 'bg-[#ede9fe] text-[#6d28d9]' :
      r === 'staff' ? 'bg-[#fff7ed] text-[#c2410c]' :
        'bg-[#f0fdf4] text-[#166534]';
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-[3px] rounded-full ${styles}`}>
      {r === 'admin' && <HiOutlineShieldCheck size={11} />}
      {role ?? '—'}
    </span>
  );
}

function StatusBadge({ isActive }) {
  return (
    <span className={`text-[11px] font-semibold px-2.5 py-[3px] rounded-full ${isActive ? 'bg-[#f0fdf4] text-[#166534]' : 'bg-[#fef2f2] text-[#991b1b]'
      }`}>
      {isActive ? 'Active' : 'Inactive'}
    </span>
  );
}

// ── Role Permissions Modal ──────────────────────────────────────────────────
function RolePermissionsModal({ roleId, roleName, onClose, onSaved }) {
  const [name, setName] = useState(roleName);
  const [allPermissions, setAllPermissions] = useState([]);
  const [checkedCodes, setCheckedCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        // 1. Fetch all available permissions
        const permsRes = await fetchPermissions();
        const rawPerms = Array.isArray(permsRes?.results) ? permsRes.results : (Array.isArray(permsRes) ? permsRes : []);
        setAllPermissions(rawPerms);
        
        // 2. Fetch all roles to get current permissions
        const rolesRes = await fetchRoles();
        const rolesList = Array.isArray(rolesRes?.results) ? rolesRes.results : (Array.isArray(rolesRes) ? rolesRes : []);
        const matchedRole = rolesList.find(r => r.id === roleId);
        
        let currentCodes = [];
        if (matchedRole && Array.isArray(matchedRole.permissions)) {
          currentCodes = matchedRole.permissions.map(p => p.code || p);
        } else if (matchedRole && Array.isArray(matchedRole.permission_codes)) {
          currentCodes = matchedRole.permission_codes;
        }
        setCheckedCodes(currentCodes);
        
        if (matchedRole?.name) {
          setName(matchedRole.name);
        }
      } catch (err) {
        console.error('Error loading role details:', err);
        setError('Failed to load role permissions');
      } finally {
        setLoading(false);
      }
    };
    loadDetails();
  }, [roleId, roleName]);

  const handleToggleCode = (code) => {
    setCheckedCodes(prev => 
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    try {
      setSaving(true);
      setError(null);
      const payload = {
        permission_codes: checkedCodes
      };
      console.log('[RolePermissionsModal] Updating role', roleId, 'payload:', JSON.stringify(payload));
      await updateRole(roleId, payload);
      onSaved();
      onClose();
    } catch (err) {
      console.error('[RolePermissionsModal] Save failed:', err?.response?.status, JSON.stringify(err?.response?.data));
      const msg = err?.response?.data?.detail ?? err?.response?.data?.message ?? JSON.stringify(err?.response?.data) ?? 'Failed to update role permissions';
      setError(String(msg));
    } finally {
      setSaving(false);
    }
  };

  // Group permissions using our robust grouping logic
  const groupedPerms = (() => {
    const grouped = {};
    allPermissions.forEach(p => {
      const code = typeof p === 'string' ? p : p.code;
      const label = typeof p === 'string' ? p : (p.name || p.code);
      if (!code) return;
      
      const parts = code.split('.');
      const mod = parts[0];
      const act = parts[1] || 'view';
      
      if (!grouped[mod]) {
        grouped[mod] = {
          key: mod,
          label: mod.charAt(0).toUpperCase() + mod.slice(1).replace('-', ' '),
          actions: []
        };
      }
      
      if (!grouped[mod].actions.find(a => a.key === act)) {
        grouped[mod].actions.push({
          key: act,
          label: act.charAt(0).toUpperCase() + act.slice(1).replace('_', ' '),
          code: code,
          name: label
        });
      }
    });
    return Object.values(grouped);
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-[#e6e8ea] flex flex-col max-h-[85vh]" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#e6e8ea] flex items-center justify-between flex-shrink-0">
          <div>
            <h3 className="text-[16px] font-bold text-[#191c1e]">Edit Role Permissions</h3>
            <p className="text-[11px] text-[#76777d]">Modify role name and grant/revoke access permissions</p>
          </div>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#f2f4f6] text-[#76777d] transition-colors">
            <MdOutlineClose size={16} />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4 min-h-0 [scrollbar-width:thin]">
          {error && (
            <div className="bg-red-50 border border-red-100 rounded-lg px-4 py-2.5 text-[12px] text-red-600">{error}</div>
          )}

          {/* Role Name */}
          <div>
            <label className="text-[11px] font-semibold text-[#76777d] mb-1.5 block">Role Name *</label>
            <input
              value={name}
              readOnly
              className="w-full border border-[#c6c6cd] bg-[#f2f4f6] text-[#76777d] cursor-not-allowed rounded-xl px-3.5 py-2.5 text-[13px] outline-none transition-all"
              required
            />
          </div>

          {/* Permissions Group */}
          <div>
            <label className="text-[11px] font-semibold text-[#76777d] mb-2 block">Permissions</label>
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="w-5 h-5 border-2 border-[#2db465] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="border border-[#e6e8ea] rounded-xl overflow-hidden divide-y divide-[#e6e8ea]">
                {groupedPerms.map((module, idx) => {
                  const ROW_COLORS = ['bg-rose-50/55', 'bg-orange-50/55', 'bg-red-50/55', 'bg-green-50/55', 'bg-blue-50/55', 'bg-yellow-50/55', 'bg-purple-50/55', 'bg-teal-50/55', 'bg-pink-50/55', 'bg-indigo-50/55', 'bg-cyan-50/55'];
                  const bgColor = ROW_COLORS[idx % ROW_COLORS.length];
                  return (
                    <div key={module.key} className={`flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 px-4 py-3 ${bgColor}`}>
                      <span className="w-28 text-[12px] font-bold text-[#191c1e]">{module.label}</span>
                      <div className="flex flex-wrap gap-4">
                        {module.actions.map(action => {
                          const isChecked = checkedCodes.includes(action.code);
                          return (
                            <label key={action.key} className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleCode(action.code)}
                                className="w-3.5 h-3.5 accent-[#2db465] cursor-pointer"
                              />
                              <span className="text-[11px] font-semibold text-[#45464d] select-none">{action.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#e6e8ea]">
            <button
              type="button"
              onClick={handleSave}
              disabled={loading || saving || !name.trim()}
              className="w-full sm:flex-1 py-2.5 bg-[#2db465] text-white text-[13px] font-semibold rounded-xl hover:bg-[#1a6b3a] disabled:opacity-50 transition-colors"
            >
              {saving ? 'Saving...' : 'Save Permissions'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 border border-[#c6c6cd] text-[13px] font-semibold text-[#45464d] rounded-xl hover:bg-[#f2f4f6] transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Add Role Modal ───────────────────────────────────────────────────────────
function AddRoleModal({ onClose, onSaved }) {
  const [name, setName] = useState('');
  const [allPermissions, setAllPermissions] = useState([]);
  const [checkedCodes, setCheckedCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        const permsRes = await fetchPermissions();
        const rawPerms = Array.isArray(permsRes?.results) ? permsRes.results : (Array.isArray(permsRes) ? permsRes : []);
        setAllPermissions(rawPerms);
      } catch (err) {
        console.error('Error loading permissions:', err);
        setError('Failed to load permissions');
      } finally {
        setLoading(false);
      }
    };
    loadDetails();
  }, []);

  const handleToggleCode = (code) => {
    setCheckedCodes(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (!name.trim()) return;
    try {
      setSaving(true);
      setError(null);
      const payload = {
        name: name.trim(),
        permission_codes: checkedCodes
      };
      console.log('[AddRoleModal] Creating role payload:', JSON.stringify(payload));
      const created = await createRole(payload);
      onSaved(created);
      onClose();
    } catch (err) {
      console.error('[AddRoleModal] Create failed:', err?.response?.status, JSON.stringify(err?.response?.data));
      const msg = err?.response?.data?.detail ?? err?.response?.data?.message ?? JSON.stringify(err?.response?.data) ?? 'Failed to create role';
      setError(String(msg));
    } finally {
      setSaving(false);
    }
  };

  const groupedPerms = (() => {
    const grouped = {};
    allPermissions.forEach(p => {
      const code = typeof p === 'string' ? p : p.code;
      const label = typeof p === 'string' ? p : (p.name || p.code);
      if (!code) return;

      const parts = code.split('.');
      const mod = parts[0];
      const act = parts[1] || 'view';

      if (!grouped[mod]) {
        grouped[mod] = {
          key: mod,
          label: mod.charAt(0).toUpperCase() + mod.slice(1).replace('-', ' '),
          actions: []
        };
      }

      if (!grouped[mod].actions.find(a => a.key === act)) {
        grouped[mod].actions.push({
          key: act,
          label: act.charAt(0).toUpperCase() + act.slice(1).replace('_', ' '),
          code: code,
          name: label
        });
      }
    });
    return Object.values(grouped);
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-[#e6e8ea] flex flex-col max-h-[85vh]" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#e6e8ea] flex items-center justify-between flex-shrink-0">
          <div>
            <h3 className="text-[16px] font-bold text-[#191c1e]">Add New Role</h3>
            <p className="text-[11px] text-[#76777d]">Create a custom role and assign permissions</p>
          </div>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#f2f4f6] text-[#76777d] transition-colors">
            <MdOutlineClose size={16} />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4 min-h-0 [scrollbar-width:thin]">
          {error && (
            <div className="bg-red-50 border border-red-100 rounded-lg px-4 py-2.5 text-[12px] text-red-600">{error}</div>
          )}

          {/* Role Name */}
          <div>
            <label className="text-[11px] font-semibold text-[#76777d] mb-1.5 block">Role Name *</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Manager, Support"
              className="w-full border border-[#c6c6cd] rounded-xl px-3.5 py-2.5 text-[13px] text-[#191c1e] outline-none focus:border-[#2db465] transition-all"
              required
              disabled={loading || saving}
              autoFocus
            />
          </div>

          {/* Permissions Group */}
          <div>
            <label className="text-[11px] font-semibold text-[#76777d] mb-2 block">Permissions</label>
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="w-5 h-5 border-2 border-[#2db465] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="border border-[#e6e8ea] rounded-xl overflow-hidden divide-y divide-[#e6e8ea]">
                {groupedPerms.map((module, idx) => {
                  const ROW_COLORS = ['bg-rose-50/55', 'bg-orange-50/55', 'bg-red-50/55', 'bg-green-50/55', 'bg-blue-50/55', 'bg-yellow-50/55', 'bg-purple-50/55', 'bg-teal-50/55', 'bg-pink-50/55', 'bg-indigo-50/55', 'bg-cyan-50/55'];
                  const bgColor = ROW_COLORS[idx % ROW_COLORS.length];
                  return (
                    <div key={module.key} className={`flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 px-4 py-3 ${bgColor}`}>
                      <span className="w-28 text-[12px] font-bold text-[#191c1e]">{module.label}</span>
                      <div className="flex flex-wrap gap-4">
                        {module.actions.map(action => {
                          const isChecked = checkedCodes.includes(action.code);
                          return (
                            <label key={action.key} className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleCode(action.code)}
                                className="w-3.5 h-3.5 accent-[#2db465] cursor-pointer"
                              />
                              <span className="text-[11px] font-semibold text-[#45464d] select-none">{action.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#e6e8ea]">
            <button
              type="button"
              onClick={handleSave}
              disabled={loading || saving || !name.trim()}
              className="w-full sm:flex-1 py-2.5 bg-[#2db465] text-white text-[13px] font-semibold rounded-xl hover:bg-[#1a6b3a] disabled:opacity-50 transition-colors"
            >
              {saving ? 'Saving...' : 'Save Role'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 border border-[#c6c6cd] text-[13px] font-semibold text-[#45464d] rounded-xl hover:bg-[#f2f4f6] transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Custom Role Dropdown ──────────────────────────────────────────────────────
function RoleSelectDropdown({ selectedRoleId, onChange }) {
  const [roles, setRoles] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const [editingRole, setEditingRole] = useState(null);
  const [isAddingRole, setIsAddingRole] = useState(false);
  
  const dropdownRef = useRef(null);

  const loadRoles = async () => {
    try {
      setLoading(true);
      const res = await fetchRoles();
      const list = Array.isArray(res?.results) ? res.results : (Array.isArray(res) ? res : []);
      setRoles(list);
      
      // Auto select the first role if none is selected and list has items
      if (list.length > 0 && !selectedRoleId) {
        onChange(list[0].id);
      }
    } catch (err) {
      console.error('Error fetching roles:', err);
      setError('Failed to load roles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedRole = roles.find(r => r.id === selectedRoleId);

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="text-[11px] font-semibold text-[#76777d] mb-1.5 block">Role *</label>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full border border-[#c6c6cd] rounded-xl px-3.5 py-2.5 text-[13px] text-[#191c1e] outline-none focus:border-[#2db465] transition-all bg-white cursor-pointer flex justify-between items-center"
      >
        <span>{selectedRole ? selectedRole.name : 'Select a Role'}</span>
        <svg className={`w-4 h-4 text-[#76777d] transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#e6e8ea] rounded-xl shadow-xl z-50 max-h-60 overflow-y-auto p-1.5 space-y-1">
          {loading && roles.length === 0 ? (
            <div className="text-[12px] text-[#76777d] p-2 text-center">Loading roles...</div>
          ) : error ? (
            <div className="text-[12px] text-red-500 p-2 text-center">{error}</div>
          ) : (
            <>
              {roles.map(role => (
                <div 
                  key={role.id}
                  className={`group flex items-center justify-between px-3 py-2 rounded-lg text-[13px] cursor-pointer transition-colors ${
                    selectedRoleId === role.id ? 'bg-[#eaf7ef] text-[#2db465] font-medium' : 'hover:bg-[#f2f4f6] text-[#191c1e]'
                  }`}
                >
                  <span className="flex-1 text-left" onClick={() => { onChange(role.id); setIsOpen(false); }}>
                    {role.name}
                  </span>
                  <button 
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingRole({ id: role.id, name: role.name });
                      setIsOpen(false);
                    }}
                    className="opacity-0 group-hover:opacity-100 text-[#76777d] hover:text-[#2db465] p-0.5 transition-opacity"
                    title="Edit role"
                  >
                    <MdOutlineEdit size={14} />
                  </button>
                </div>
              ))}
            </>
          )}

          <div className="border-t border-[#e6e8ea] my-1"></div>

          <button 
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsAddingRole(true);
              setIsOpen(false);
            }}
            className="w-full flex items-center justify-center gap-1 py-1.5 text-[12px] text-[#2db465] hover:bg-[#eaf7ef] rounded-lg transition-colors font-medium"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add New Role
          </button>
        </div>
      )}

      {editingRole && (
        <RolePermissionsModal
          roleId={editingRole.id}
          roleName={editingRole.name}
          onClose={() => setEditingRole(null)}
          onSaved={() => {
            loadRoles();
          }}
        />
      )}

      {isAddingRole && (
        <AddRoleModal
          onClose={() => setIsAddingRole(false)}
          onSaved={async (created) => {
            await loadRoles();
            if (created?.id) {
              onChange(created.id);
            }
          }}
        />
      )}
    </div>
  );
}

// ── User Form Modal (Create & Edit) ───────────────────────────────────────────
function UserFormModal({ userToEdit, onClose, onSaved }) {
  const [form, setForm] = useState(() => {
    if (userToEdit) {
      return {
        first_name: userToEdit.firstName || '',
        last_name: userToEdit.lastName || '',
        email: userToEdit.email || '',
        password: '',
        phone: userToEdit.phone || '',
        role_id: userToEdit.roleData?.id || '',
        admin_mfa_enabled: userToEdit.admin_mfa_enabled || false,
      };
    }
    return {
      first_name: '', last_name: '', email: '', password: '', phone: '', 
      role_id: '',
      admin_mfa_enabled: false,
    };
  });

  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [emailErr, setEmailErr] = useState(null);

  const passErr = form.password.length > 0 && (
    form.password.length < 8 ? 'Must be at least 8 characters.' :
      /^\d+$/.test(form.password) ? 'Cannot be entirely numeric.' : null
  );
  
  const isValid = (userToEdit ? true : (form.first_name.trim() && form.email.trim() && !emailErr)) && form.role_id &&
    (userToEdit ? (!form.password || passErr === null) : (form.password.length >= 8 && !passErr));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValid) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        is_staff: true,
        admin_mfa_enabled: form.admin_mfa_enabled,
        role_id: Number(form.role_id),
      };
      
      if (form.password) {
        payload.password = form.password;
      }

      if (userToEdit) {
        await updateUser(userToEdit.id, payload);
      } else {
        await createUser(payload);
      }
      onSaved();
    } catch (err) {
      const data = err?.response?.data;
      if (data && typeof data === 'object' && data.email && Array.isArray(data.email)) {
        setEmailErr(data.email[0]);
      } else {
        const msg = data?.detail ?? data?.message ?? JSON.stringify(data) ?? 'Failed to save account.';
        setError(msg);
      }
      console.error('[UserMgmt] save failed:', err);
    } finally {
      setSaving(false);
    }
  };

  const field = (label, key, props = {}) => (
    <div>
      <label className="text-[11px] font-semibold text-[#76777d] mb-1.5 block">{label}</label>
      <input
        value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        className="w-full border border-[#c6c6cd] rounded-xl px-3.5 py-2.5 text-[13px] text-[#191c1e] outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465]/20 transition-all"
        {...props}
      />
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-[#e6e8ea]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#e6e8ea] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#ede9fe] flex items-center justify-center">
              <HiOutlineUserAdd size={16} className="text-[#6d28d9]" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-[#191c1e]">{userToEdit ? 'Edit Account' : 'Create New Account'}</h2>
              <p className="text-[11px] text-[#76777d]">They'll receive an email to set their password</p>
            </div>
          </div>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#f2f4f6] text-[#76777d] transition-colors">
            <MdOutlineClose size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} autoComplete="off" className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="bg-red-50 border border-red-100 rounded-lg px-4 py-2.5 text-[12px] text-red-600">{error}</div>
          )}

          {/* Name row */}
          {!userToEdit && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {field('First Name *', 'first_name', { placeholder: 'Jane', required: true })}
              {field('Last Name', 'last_name', { placeholder: 'Doe' })}
            </div>
          )}

          {/* Email and Phone */}
          {!userToEdit && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-[#76777d] mb-1.5 block">Email Address *</label>
                <div className="relative">
                  <HiOutlineMail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#76777d]" />
                  <input type="email" value={form.email} required
                    disabled={!!userToEdit}
                    autoComplete="off"
                    onChange={e => { setForm(f => ({ ...f, email: e.target.value })); setEmailErr(null); }}
                    placeholder="jane@example.com"
                    className={`w-full border rounded-xl pl-9 pr-3.5 py-2.5 text-[13px] text-[#191c1e] outline-none focus:ring-1 transition-all ${emailErr ? 'border-red-400 focus:border-red-400 focus:ring-red-200' : 'border-[#c6c6cd] focus:border-[#2db465] focus:ring-[#2db465]/20'
                      }`}
                  />
                </div>
                {emailErr && <p className="text-[11px] text-red-500 mt-1">{emailErr}</p>}
              </div>
              {field('Phone (optional)', 'phone', { placeholder: '+971501234567', type: 'tel' })}
            </div>
          )}

          {/* Password and Role */}
          <div className={`grid ${userToEdit ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-3`}>
            {!userToEdit && (
              <div>
                <label className="text-[11px] font-semibold text-[#76777d] mb-1.5 block">Password *</label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form.password} required
                    autoComplete="new-password"
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="Min. 8 chars, not all nums"
                    className={`w-full border rounded-xl px-3.5 pr-10 py-2.5 text-[13px] text-[#191c1e] outline-none transition-all focus:ring-1 ${passErr ? 'border-red-400 focus:border-red-400 focus:ring-red-200' :
                      form.password.length >= 8 ? 'border-green-400 focus:border-green-400 focus:ring-green-100' :
                        'border-[#c6c6cd] focus:border-[#2db465] focus:ring-[#2db465]/20'
                      }`}
                  />
                  <button type="button" onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-[#76777d] hover:text-[#2db465]">
                    {showPass ? 'Hide' : 'Show'}
                  </button>
                </div>
                {passErr
                  ? <p className="text-[11px] text-red-500 mt-1">{passErr}</p>
                  : form.password.length >= 8
                    ? <p className="text-[11px] text-green-600 mt-1">✓ Password looks good</p>
                    : <p className="text-[11px] text-[#76777d] mt-1">Min. 8 chars, not all numbers</p>
                }
              </div>
            )}

            <RoleSelectDropdown
              selectedRoleId={form.role_id}
              onChange={(roleId) => setForm(f => ({ ...f, role_id: roleId }))}
            />
          </div>

          {/* MFA Selection */}
          <div className="flex items-start gap-2.5 py-1.5">
            <input
              type="checkbox"
              id="admin_mfa_enabled"
              checked={form.admin_mfa_enabled}
              onChange={e => setForm(f => ({ ...f, admin_mfa_enabled: e.target.checked }))}
              className="w-4 h-4 mt-0.5 accent-[#2db465] rounded cursor-pointer"
            />
            <div className="cursor-pointer select-none" onClick={() => setForm(f => ({ ...f, admin_mfa_enabled: !f.admin_mfa_enabled }))}>
              <label htmlFor="admin_mfa_enabled" className="text-[13px] font-semibold text-[#191c1e] cursor-pointer">
                Enable Multi-Factor Authentication (MFA)
              </label>
              <p className="text-[11px] text-[#76777d] mt-0.5">Secure this account with two-step verification</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <button type="submit" disabled={!isValid || saving}
              className="w-full sm:flex-1 py-2.5 bg-[#2db465] text-white text-[13px] font-semibold rounded-xl hover:bg-[#1a6b3a] disabled:opacity-50 transition-colors">
              {saving ? 'Saving…' : (userToEdit ? 'Save Changes' : 'Create Account')}
            </button>
            <button type="button" onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 border border-[#c6c6cd] text-[13px] font-semibold text-[#45464d] rounded-xl hover:bg-[#f2f4f6] transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


// ── User Details Modal (Read Only) ────────────────────────────────────────────
function UserDetailsModal({ user, onClose }) {
  const [rolePermissions, setRolePermissions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadRoleDetails = async () => {
      if (!user.roleData?.id) {
        return;
      }
      try {
        setLoading(true);
        const res = await fetchRoles();
        const list = Array.isArray(res?.results) ? res.results : (Array.isArray(res) ? res : []);
        const matchedRole = list.find(r => r.id === user.roleData.id);
        if (matchedRole && matchedRole.permissions) {
          setRolePermissions(matchedRole.permissions);
        } else if (user.roleData.permissions) {
          setRolePermissions(user.roleData.permissions);
        }
      } catch (err) {
        console.error('Failed to load role permissions:', err);
        if (user.roleData?.permissions) {
          setRolePermissions(user.roleData.permissions);
        }
      } finally {
        setLoading(false);
      }
    };
    loadRoleDetails();
  }, [user]);

  const isAdmin = user.isSuperuser || user.role?.toLowerCase() === 'admin';

  // Helper to check if a permission is present
  const hasPermission = (code) => {
    if (isAdmin) return true;
    return rolePermissions.some(p => p.code === code);
  };

  const PERMISSION_CONFIG = [
    { key: 'dashboard', label: 'Dashboard', actions: [{ key: 'view', label: 'View' }] },
    { key: 'orders', label: 'Orders', actions: [{ key: 'view', label: 'View' }, { key: 'update_status', label: 'Update Status' }] },
    { key: 'customers', label: 'Customers', actions: [{ key: 'view', label: 'View' }, { key: 'manage', label: 'Manage' }] },
    { key: 'returns', label: 'Returns', actions: [{ key: 'view', label: 'View' }, { key: 'manage', label: 'Manage' }] },
    { key: 'cms', label: 'CMS', actions: [{ key: 'view', label: 'View' }, { key: 'manage', label: 'Manage' }] },
    { key: 'banners', label: 'Banners', actions: [{ key: 'view', label: 'View' }, { key: 'manage', label: 'Manage' }] },
    { key: 'users', label: 'Users', actions: [{ key: 'view', label: 'View' }, { key: 'manage', label: 'Manage' }] },
    { key: 'reports', label: 'Reports', actions: [{ key: 'view', label: 'View' }, { key: 'manage', label: 'Export/Manage' }] },
    { key: 'finance', label: 'Finance', actions: [{ key: 'view', label: 'View' }, { key: 'manage', label: 'Manage' }] },
    { key: 'transactions', label: 'Transactions', actions: [{ key: 'view', label: 'View' }] },
    { key: 'delivery-zones', label: 'Delivery Zones', actions: [{ key: 'view', label: 'View' }, { key: 'manage', label: 'Manage' }] },
    { key: 'stores', label: 'Stores', actions: [{ key: 'view', label: 'View' }, { key: 'manage', label: 'Manage' }] },
    { key: 'super-coins', label: 'Super Coins', actions: [{ key: 'view', label: 'View' }, { key: 'manage', label: 'Manage' }] },
    { key: 'activity-logs', label: 'Activity Logs', actions: [{ key: 'view', label: 'View' }] }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-[#e6e8ea]" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#e6e8ea] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#eaf7ef] flex items-center justify-center">
              <HiOutlineUsers size={16} className="text-[#2db465]" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-[#191c1e]">Account Details</h2>
              <p className="text-[11px] text-[#76777d]">View detailed user information and permissions</p>
            </div>
          </div>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#f2f4f6] text-[#76777d] transition-colors">
            <MdOutlineClose size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Main Info */}
          <div className="grid grid-cols-2 gap-4 bg-[#f7f9fb] p-4 rounded-xl border border-[#e6e8ea]">
            <div>
              <p className="text-[11px] font-semibold text-[#76777d] uppercase tracking-wider">First Name</p>
              <p className="text-[14px] font-semibold text-[#191c1e] mt-0.5">{user.firstName || '—'}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#76777d] uppercase tracking-wider">Last Name</p>
              <p className="text-[14px] font-semibold text-[#191c1e] mt-0.5">{user.lastName || '—'}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#76777d] uppercase tracking-wider">Email Address</p>
              <p className="text-[14px] font-semibold text-[#191c1e] mt-0.5">{user.email || '—'}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#76777d] uppercase tracking-wider">Phone</p>
              <p className="text-[14px] font-semibold text-[#191c1e] mt-0.5">{user.phone || '—'}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#76777d] uppercase tracking-wider">Role</p>
              <div className="mt-1">
                <RoleBadge role={user.role} />
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#76777d] uppercase tracking-wider">Multi-Factor Authentication (MFA)</p>
              <p className={`text-[13px] font-semibold mt-1 inline-flex items-center gap-1 px-2.5 py-[3px] rounded-full ${
                user.admin_mfa_enabled ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
              }`}>
                {user.admin_mfa_enabled ? '✓ Enabled' : '✗ Disabled'}
              </p>
            </div>
          </div>

          {/* Permissions */}
          <div>
            <h3 className="text-[12px] font-bold text-[#191c1e] mb-2.5 uppercase tracking-wider">Role Permissions</h3>
            {loading ? (
              <div className="flex justify-center py-6">
                <div className="w-5 h-5 border-2 border-[#2db465] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="border border-[#e6e8ea] rounded-xl overflow-hidden divide-y divide-[#e6e8ea]">
                {PERMISSION_CONFIG.map((module, idx) => {
                  const ROW_COLORS = ['bg-rose-50/50', 'bg-orange-50/50', 'bg-red-50/50', 'bg-green-50/50', 'bg-blue-50/50', 'bg-yellow-50/50', 'bg-purple-50/50', 'bg-teal-50/50', 'bg-pink-50/50', 'bg-indigo-50/50', 'bg-cyan-50/50'];
                  const bgColor = ROW_COLORS[idx % ROW_COLORS.length];
                  return (
                    <div key={module.key} className={`flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 px-4 py-3.5 ${bgColor}`}>
                      <span className="w-28 text-[12px] font-bold text-[#191c1e]">{module.label}</span>
                      <div className="flex flex-wrap gap-4">
                        {module.actions.map(action => {
                          const permitted = hasPermission(`${module.key}.${action.key}`);
                          return (
                            <span 
                              key={action.key} 
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                                permitted ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-400 line-through decoration-gray-300'
                              }`}
                            >
                              {permitted ? '✓' : '✗'} {action.label}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button 
              type="button" 
              onClick={onClose}
              className="px-5 py-2 border border-[#c6c6cd] text-[13px] font-semibold text-[#45464d] rounded-xl hover:bg-[#f2f4f6] transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


// ── Main Page ─────────────────────────────────────────────────────────────────
export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  
  // null = hidden, 'new' = creating, object = editing
  const [modalUser, setModalUser] = useState(null); 
  const [selectedDetailUser, setSelectedDetailUser] = useState(null);
  
  const [actionId, setActionId] = useState(null); // for deactivate/reactivate spinner

  const load = useCallback(async () => {
    try {
      setLoading(true); setError(null);
      const data = await fetchUsersList();
      const results = data?.results ?? data ?? [];
      setUsers(results.map(mapUser));
    } catch (e) {
      console.error('[UserMgmt] load failed:', e);
      setError('Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Reload from server after create/edit so list always matches the DB
  const handleSaved = () => { setModalUser(null); load(); };

  const handleToggleStatus = async (user) => {
    setActionId(user.id);
    try {
      if (user.isActive) {
        await deactivateUser(user.id);
        setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isActive: false } : u));
      } else {
        await reactivateUser(user.id);
        setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isActive: true } : u));
      }
    } catch (e) {
      console.error('[UserMgmt] status toggle failed:', e);
    } finally {
      setActionId(null);
    }
  };

  const handleDeleteUser = (user) => {
    toast.warn(
      ({ closeToast }) => (
        <div className="p-1">
          <p className="text-[13px] font-semibold text-[#191c1e] mb-2.5">
            Are you sure you want to permanently delete {user.name}?
          </p>
          <div className="flex justify-end gap-2">
            <button
              onClick={closeToast}
              className="px-3 py-1 text-[11px] font-semibold border border-[#c6c6cd] text-[#45464d] rounded-lg hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={async () => {
                closeToast();
                setActionId(`del-${user.id}`);
                try {
                  await deleteUser(user.id);
                  setUsers(prev => prev.filter(u => u.id !== user.id));
                  toast.success(`Successfully deleted ${user.name}`);
                } catch (e) {
                  console.error('[UserMgmt] delete failed:', e);
                  toast.error(`Failed to delete ${user.name}`);
                } finally {
                  setActionId(null);
                }
              }}
              className="px-3 py-1 text-[11px] font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Delete
            </button>
          </div>
        </div>
      ),
      {
        position: "top-center",
        autoClose: false,
        closeOnClick: false,
        draggable: false,
        closeButton: false,
      }
    );
  };

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.role.toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = users.filter(u => u.isActive).length;
  const inactiveCount = users.filter(u => !u.isActive).length;

  return (
    <div className="p-4 sm:p-6 h-full overflow-hidden flex flex-col font-['Inter'] bg-[#f2f4f6] text-[#191c1e] antialiased">

      {/* Form modal */}
      {modalUser && (
        <UserFormModal 
          userToEdit={modalUser === 'new' ? null : modalUser} 
          onClose={() => setModalUser(null)} 
          onSaved={handleSaved} 
        />
      )}

      {/* Detail modal */}
      {selectedDetailUser && (
        <UserDetailsModal 
          user={selectedDetailUser} 
          onClose={() => setSelectedDetailUser(null)} 
        />
      )}

      {/* Page header */}
      <div className="flex-shrink-0 mb-5">
        <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
          {/* Stats */}
          {!loading && !error && (
            <div className="flex-1 w-full flex sm:grid overflow-x-auto sm:overflow-visible gap-4 sm:grid-cols-2 lg:grid-cols-3 pb-2 sm:pb-0 [scrollbar-width:none]">
              {[
                { label: 'Total Users', value: users.length, color: 'bg-[#ccfbf1]' },
                { label: 'Active', value: activeCount, color: 'bg-[#dbeafe]' },
                { label: 'Inactive', value: inactiveCount, color: 'bg-[#fce7f3]' },
              ].map(s => (
                <div key={s.label} className={`min-w-[140px] sm:min-w-0 flex-shrink-0 sm:flex-shrink group relative rounded-xl p-4 border border-transparent ${s.color} hover:shadow-lg hover:shadow-slate-300/50 transition-all duration-300 hover:-translate-y-1 hover:scale-[1.03] hover:brightness-[0.98] cursor-pointer overflow-hidden`}>
                  <p className="text-[11px] text-slate-500 uppercase tracking-wider font-bold mb-2">{s.label}</p>
                  <p className="text-2xl font-bold text-slate-800">{s.value}</p>
                </div>
              ))}
            </div>
          )}

          {/* New Account Button */}
          <button onClick={() => setModalUser('new')}
            className="flex-shrink-0 flex items-center gap-2 px-4 py-2.5 bg-[#2db465] text-white text-[13px] font-semibold rounded-xl hover:bg-[#1a6b3a] transition-colors shadow-sm self-start xl:self-center">
            <HiOutlineUserAdd size={16} /> New Account
          </button>
        </div>
      </div>

      {/* Table card */}
      <div className="flex-1 overflow-hidden bg-white rounded-2xl border border-[#e6e8ea] shadow-sm flex flex-col">
        {/* Search bar */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e6e8ea] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 flex-shrink-0">
          <div className="relative w-full sm:max-w-xs">
            <HiOutlineSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#76777d]" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, email or role…"
              className="w-full pl-8 pr-3 py-2 border border-[#e6e8ea] rounded-xl text-[12px] outline-none focus:border-[#2db465] transition-colors bg-[#f7f9fb]"
            />
          </div>

        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto [scrollbar-width:thin] [scrollbar-color:#c6c6cd_transparent]">
          {loading ? (
            <Spinner />
          ) : error ? (
            <div className="flex flex-col items-center py-12 gap-2">
              <p className="text-[13px] text-red-500">{error}</p>
              <button onClick={load} className="text-[12px] text-[#2db465] underline">Retry</button>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState message={search ? 'No users match your search.' : 'No users yet.'} />
          ) : (
            <div className="min-w-[800px]">
              <table className="w-full text-left">
                <thead className="bg-[#eaf7ef] sticky top-0 z-10">
                  <tr>
                  {['Name & Email', 'Role', 'Status', 'Joined', 'Actions'].map(h => (
                    <th key={h} className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#76777d] border-b border-[#e6e8ea]">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6e8ea]">
                {filtered.map(user => (
                  <tr key={user.id} className={`group transition-colors hover:bg-[#f2fbf6] cursor-pointer ${!user.isActive ? 'opacity-60' : ''}`} onClick={() => setSelectedDetailUser(user)}>

                    {/* Name & Email */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold flex-shrink-0"
                          style={{
                            background: `hsl(${(user.name.charCodeAt(0) * 37) % 360}, 60%, 90%)`,
                            color: `hsl(${(user.name.charCodeAt(0) * 37) % 360}, 60%, 30%)`,
                          }}>
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-[13px] font-semibold text-[#191c1e] group-hover:text-[#2db465] transition-colors">{user.name}</p>
                          <p className="text-[11px] text-[#76777d] group-hover:text-[#2db465] transition-colors">{user.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-5 py-3.5">
                      <RoleBadge role={user.role} />
                    </td>

                    {/* Status */}
                    <td className="px-5 py-3.5">
                      <StatusBadge isActive={user.isActive} />
                    </td>

                    {/* Joined */}
                    <td className="px-5 py-3.5">
                      <span className="text-[12px] text-[#76777d]">
                        {user.joinedAt
                          ? new Date(user.joinedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                          : '—'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        {/* Edit role/permissions */}
                        <button onClick={(e) => { e.stopPropagation(); setModalUser(user); }}
                          title="Edit user"
                          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#e6e8ea] text-[#45464d] transition-colors">
                          <MdOutlineEdit size={14} />
                        </button>

                        {/* Deactivate / Reactivate */}
                        <button
                          onClick={(e) => { e.stopPropagation(); handleToggleStatus(user); }}
                          disabled={actionId === user.id || actionId === `del-${user.id}`}
                          title={user.isActive ? 'Deactivate account' : 'Reactivate account'}
                          className={`w-7 h-7 flex items-center justify-center rounded-lg transition-colors disabled:opacity-40 ${user.isActive
                            ? 'hover:bg-orange-50 text-orange-500'
                            : 'hover:bg-green-50 text-green-600'
                            }`}>
                          {actionId === user.id ? (
                            <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : user.isActive ? (
                            <MdOutlinePersonOff size={15} />
                          ) : (
                            <MdOutlinePersonAddAlt1 size={15} />
                          )}
                        </button>

                        {/* Delete */}
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDeleteUser(user); }}
                          disabled={actionId === `del-${user.id}` || actionId === user.id}
                          title="Delete account"
                          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-red-500 transition-colors disabled:opacity-40">
                          {actionId === `del-${user.id}` ? (
                            <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <MdOutlineDeleteOutline size={15} />
                          )}
                        </button>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Info footer */}

    </div>
  );
}
