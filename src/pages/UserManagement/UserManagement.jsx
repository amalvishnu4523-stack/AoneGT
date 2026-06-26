import { useState, useEffect, useCallback } from 'react';
import {
  HiOutlineUsers, HiOutlineUserAdd, HiOutlineShieldCheck,
  HiOutlineMail, HiOutlineSearch,
} from 'react-icons/hi';
import {
  MdOutlineEdit, MdOutlineCheck, MdOutlineClose,
  MdOutlinePersonOff, MdOutlinePersonAddAlt1, MdOutlineDeleteOutline
} from 'react-icons/md';
import { fetchUsersList, createUser, updateUser, deactivateUser, reactivateUser, deleteUser } from '../../services/userService';

// ── Helpers ───────────────────────────────────────────────────────────────────
const ROLES = ['Admin', 'Delivery Boy', 'Manager', 'Staff', 'Support'];

// Map UI role label → API boolean flags
// All dashboard users must be staff (is_staff: true) to appear in the admin list
const roleToFlags = (role) => ({
  is_superuser: role === 'Admin' || role === 'Manager', // Assuming Manager is top tier, or set to false
  is_staff: true,   // always true — non-staff users won't appear in /api/admin/users/
});

const mapUser = (raw) => {
  const firstName = raw.first_name ?? '';
  const lastName = raw.last_name ?? '';
  const fullName = [firstName, lastName].filter(Boolean).join(' ') || raw.name || raw.email || '—';
  // If role has a name and it's in our base ROLES, use it. Otherwise fallback.
  const uiRole = (raw.role && raw.role.name && ROLES.includes(raw.role.name)) 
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
    roleData: raw.role, // raw role object containing ID and permissions
    isSuperuser: raw.is_superuser ?? false,
    isStaff: raw.is_staff ?? false,
    isActive: raw.is_active ?? raw.status === 'active',
    lastLogin: raw.last_login ?? null,
    joinedAt: raw.created_at ?? raw.date_joined ?? null,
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

const getPermissionsForRole = (role) => {
  const perms = {};
  PERMISSION_CONFIG.forEach(module => {
    perms[module.key] = {};
    module.actions.forEach(action => {
      let isTicked = false;
      if (role === 'Admin') {
        isTicked = true;
      } else if (role === 'Delivery Boy') {
        isTicked = false;
      } else {
        const untickedModules = ['cms', 'banners', 'users', 'reports', 'finance', 'delivery-zones', 'stores', 'super-coins', 'activity-logs'];
        if (untickedModules.includes(module.key)) {
          isTicked = false;
        } else {
          isTicked = true;
        }
      }
      perms[module.key][action.key] = isTicked;
    });
  });
  return perms;
};

// ── User Form Modal (Create & Edit) ───────────────────────────────────────────
function UserFormModal({ userToEdit, onClose, onSaved }) {
  const [form, setForm] = useState(() => {
    if (userToEdit) {
      const perms = {};
      PERMISSION_CONFIG.forEach(m => {
        perms[m.key] = {};
        m.actions.forEach(a => { perms[m.key][a.key] = false; });
      });

      if (userToEdit.roleData?.permissions?.length > 0) {
        userToEdit.roleData.permissions.forEach(p => {
          const [mod, act] = p.code.split('.');
          if (perms[mod]) perms[mod][act] = true;
        });
      } else if (userToEdit.role === 'Admin') {
        PERMISSION_CONFIG.forEach(m => {
          m.actions.forEach(a => { perms[m.key][a.key] = true; });
        });
      }

      return {
        first_name: userToEdit.firstName || '',
        last_name: userToEdit.lastName || '',
        email: userToEdit.email || '',
        password: '',
        phone: userToEdit.phone || '',
        role: ROLES.includes(userToEdit.role) ? userToEdit.role : 'Staff',
        permissions: perms
      };
    }
    return {
      first_name: '', last_name: '', email: '', password: '', phone: '', 
      role: 'Staff',
      permissions: getPermissionsForRole('Staff')
    };
  });

  const togglePermission = (module, action) => {
    setForm(f => ({
      ...f,
      permissions: {
        ...f.permissions,
        [module]: {
          ...f.permissions[module],
          [action]: !f.permissions[module][action]
        }
      }
    }));
  };

  const isAllSelected = PERMISSION_CONFIG.every(module =>
    module.actions.every(action => form.permissions[module.key]?.[action.key])
  );

  const handleSelectAll = () => {
    const nextState = !isAllSelected;
    const newPermissions = {};
    PERMISSION_CONFIG.forEach(module => {
      newPermissions[module.key] = {};
      module.actions.forEach(action => {
        newPermissions[module.key][action.key] = nextState;
      });
    });
    setForm(f => ({ ...f, permissions: newPermissions }));
  };
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [emailErr, setEmailErr] = useState(null);

  const passErr = form.password.length > 0 && (
    form.password.length < 8 ? 'Must be at least 8 characters.' :
      /^\d+$/.test(form.password) ? 'Cannot be entirely numeric.' : null
  );
  const isValid = form.first_name.trim() && form.email.trim() && !emailErr &&
    (userToEdit ? (!form.password || passErr === null) : (form.password.length >= 8 && !passErr));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValid) return;
    setSaving(true);
    setError(null);
    try {
      // Collect selected permission codes (keys already match backend format)
      const permissionCodes = [];
      Object.keys(form.permissions).forEach(mod => {
        Object.keys(form.permissions[mod]).forEach(act => {
          if (form.permissions[mod][act]) {
            permissionCodes.push(`${mod}.${act}`);
          }
        });
      });

      let roleId = null;

      // For non-Admin roles, we just fetch the roles and map the dropdown to the correct role_id
      if (form.role !== 'Admin') {
        const { fetchRoles } = await import('../../services/roleService');
        
        // Fetch all roles to find the ID of the selected role
        const rolesRes = await fetchRoles();
        const allRoles = Array.isArray(rolesRes?.results) ? rolesRes.results : (Array.isArray(rolesRes) ? rolesRes : []);
        
        // Find the matching system role by name (e.g. 'Manager', 'Staff', 'Delivery Boy')
        const systemRole = allRoles.find(r => r.name === form.role);
        
        if (systemRole) {
          roleId = systemRole.id;
        }
      }

      const payload = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        ...roleToFlags(form.role),
      };
      
      // Explicitly include role_id or set it to null
      payload.role_id = roleId;
      
      // Pass permission codes to backend
      if (form.role !== 'Admin') {
        payload.permission_codes = permissionCodes;
      }
      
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {field('First Name *', 'first_name', { placeholder: 'Jane', required: true })}
            {field('Last Name', 'last_name', { placeholder: 'Doe' })}
          </div>

          {/* Email and Phone */}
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

            <div>
              <label className="text-[11px] font-semibold text-[#76777d] mb-1.5 block">Role *</label>
              <select
                value={form.role}
                onChange={e => setForm(f => ({ ...f, role: e.target.value, permissions: getPermissionsForRole(e.target.value) }))}
                className="w-full border border-[#c6c6cd] rounded-xl px-3.5 py-2.5 text-[13px] text-[#191c1e] outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465]/20 transition-all bg-white"
              >
                {ROLES.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Permissions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] font-semibold text-[#76777d] block mb-0">Permissions</label>
              <label className={`flex items-center gap-1.5 ${form.role === 'Admin' ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}>
                <input
                  type="checkbox"
                  checked={form.role === 'Admin' ? true : isAllSelected}
                  onChange={handleSelectAll}
                  disabled={form.role === 'Admin'}
                  className={`w-3.5 h-3.5 accent-[#2db465] ${form.role === 'Admin' ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                />
                <span className="text-[11px] font-semibold text-[#45464d] select-none">Select All</span>
              </label>
            </div>
            <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
              {PERMISSION_CONFIG.map((module, idx) => {
                const ROW_COLORS = ['bg-rose-50', 'bg-orange-50', 'bg-red-50', 'bg-green-50', 'bg-blue-50', 'bg-yellow-50', 'bg-purple-50', 'bg-teal-50', 'bg-pink-50', 'bg-indigo-50', 'bg-cyan-50'];
                const bgColor = ROW_COLORS[idx % ROW_COLORS.length];
                return (
                  <div key={module.key} className={`flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 px-4 py-3 ${bgColor} ${idx !== PERMISSION_CONFIG.length - 1 ? 'border-b border-[#e6e8ea]' : ''}`}>
                    <span className="w-24 text-[12px] font-semibold text-[#191c1e]">{module.label}</span>
                    <div className="flex flex-wrap gap-4">
                      {module.actions.map(action => (
                        <label key={action.key} className={`flex items-center gap-1.5 ${form.role === 'Admin' ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}>
                          <input
                            type="checkbox"
                            checked={form.role === 'Admin' ? true : (form.permissions[module.key]?.[action.key] || false)}
                            onChange={() => togglePermission(module.key, action.key)}
                            disabled={form.role === 'Admin'}
                            className={`w-3.5 h-3.5 accent-[#2db465] ${form.role === 'Admin' ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                          />
                          <span className="text-[11px] text-[#45464d] select-none">{action.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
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


// ── Main Page ─────────────────────────────────────────────────────────────────
export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  
  // null = hidden, 'new' = creating, object = editing
  const [modalUser, setModalUser] = useState(null); 
  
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

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Are you sure you want to permanently delete ${user.name}?`)) return;
    setActionId(`del-${user.id}`);
    try {
      await deleteUser(user.id);
      setUsers(prev => prev.filter(u => u.id !== user.id));
    } catch (e) {
      console.error('[UserMgmt] delete failed:', e);
      alert('Failed to delete user.');
    } finally {
      setActionId(null);
    }
  };

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.role.toLowerCase().includes(search.toLowerCase())
  );

  const adminCount = users.filter(u => u.role?.toLowerCase() === 'admin').length;
  const staffCount = users.filter(u => u.role?.toLowerCase() === 'staff').length;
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

      {/* Page header */}
      <div className="flex-shrink-0 mb-5">
        <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
          {/* Stats */}
          {!loading && !error && (
            <div className="flex-1 w-full flex sm:grid overflow-x-auto sm:overflow-visible gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 pb-2 sm:pb-0 [scrollbar-width:none]">
              {[
                { label: 'Total Users', value: users.length, color: 'bg-[#ccfbf1]' },
                { label: 'Admins', value: adminCount, color: 'bg-[#fee2e2]' },
                { label: 'Staff', value: staffCount, color: 'bg-[#ffedd5]' },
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
                  <tr key={user.id} className={`group transition-colors hover:bg-[#f2fbf6] ${!user.isActive ? 'opacity-60' : ''}`}>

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
                        <button onClick={() => setModalUser(user)}
                          title="Edit user"
                          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#e6e8ea] text-[#45464d] transition-colors">
                          <MdOutlineEdit size={14} />
                        </button>

                        {/* Deactivate / Reactivate */}
                        <button
                          onClick={() => handleToggleStatus(user)}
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
                          onClick={() => handleDeleteUser(user)}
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
