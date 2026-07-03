import { useState, useEffect, useCallback } from 'react';
import { HiOutlineSearch } from 'react-icons/hi';
import { MdOutlineKeyboardArrowRight, MdOutlineKeyboardArrowLeft } from 'react-icons/md';
import CustomerDetails from '../../components/customerdetailcomponent/CustomerDetails';
import { getCustomers, updateCustomerStatus } from '../../services/customerService';
import useDashboardSocket from '../../services/socketService/useDashboardSocket';

// ── Avatar helpers ────────────────────────────────────────────────────────────
const getInitials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

const AVATAR_COLORS = [
  '#3B82F6', '#8B5CF6', '#EF4444',
  '#10B981', '#F59E0B', '#EC4899', '#06B6D4',
];

const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
};

// ── Map raw API row → display shape ──────────────────────────────────────────
// Confirmed API fields: customer_id, name, first_name, last_name,
// email, phone, is_active, orders_count, super_coins_balance,
// total_spent, created_at
const mapCustomer = (raw, idx) => {
  const name =
    raw.name ??
    ((`${raw.first_name ?? ''} ${raw.last_name ?? ''}`).trim() || '—');
  return {
    id: raw.customer_id ?? raw.id,
    displayId: String(raw.customer_id ?? raw.id),
    name,
    email: raw.email ?? '—',
    phone: raw.phone ?? '—',
    orders: raw.orders_count ?? 0,
    active: raw.is_active ?? true,
    superCoins: raw.super_coins_balance ?? 0,
    totalSpent: raw.total_spent ?? '0.00',
    registeredOn: fmtDate(raw.created_at),
    avatarColor: AVATAR_COLORS[idx % AVATAR_COLORS.length],
  };
};

// ── Component ─────────────────────────────────────────────────────────────────
export default function CustomerManagement() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ pageSize: 10, total: 0, totalPages: 1 });

  // Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(0);

  // ── Debounce search input ─────────────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  // ── Fetch customers from API ──────────────────────────────────────────────
  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getCustomers({
        search: debouncedSearch,
        page: currentPage,
        pageSize: 10
      });
      const results = data?.results ?? (Array.isArray(data) ? data : []);
      const total = data?.count ?? results.length;
      setCustomers(results.map(mapCustomer));
      setPagination({
        pageSize: 10,
        total,
        totalPages: Math.max(1, Math.ceil(total / 10)),
      });
    } catch (err) {
      console.error('[CustomerManagement] fetch failed:');
      console.error('  status:', err?.response?.status);
      console.error('  url:', err?.config?.url);
      console.error('  data:', err?.response?.data);
      setError('Failed to load customers. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, currentPage]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  // Reset page when search query changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentPage(1);
  }, [debouncedSearch]);

  // ── WebSocket: re-fetch customers when backend signals list is stale ────────
  const handleSocketMessage = useCallback((data) => {
    const refresh = data.refresh ?? [];
    if (refresh.includes('customers.list')) {
      console.log(`[WS] ${data.event} → re-fetching customers list`);
      fetchCustomers();
    }
  }, [fetchCustomers]);

  useDashboardSocket(handleSocketMessage);

  // ── Drawer open / close ───────────────────────────────────────────────────
  const openDrawer = (c, idx) => { setSelected(c); setSelectedIdx(idx); setDrawerOpen(true); };
  const closeDrawer = () => {
    setDrawerOpen(false);
    setTimeout(() => setSelected(null), 300);
  };

  // ── Toggle active / inactive ──────────────────────────────────────────────
  const handleToggleStatus = useCallback(async (customerId) => {
    const target = customers.find(c => String(c.id) === String(customerId));
    if (!target) return;
    const newStatus = target.active ? 'inactive' : 'active';
    try {
      await updateCustomerStatus(target.id, { status: newStatus });
      const updated = { ...target, active: !target.active };
      setCustomers(prev => prev.map(c => c.id === target.id ? updated : c));
      setSelected(prev => prev?.id === target.id ? updated : prev);
    } catch (err) {
      const msg =
        err?.response?.data?.detail ??
        err?.response?.data?.message ??
        'Failed to update status.';
      alert(`Status update failed: ${msg}`);
    }
  }, [customers]);

  return (
    <div className="p-4 sm:p-6 h-full overflow-hidden flex flex-col font-['Inter'] bg-[#f2f4f6] text-[#191c1e] antialiased">

      {/* ── Search bar ───────────────────────────────────────────── */}
      <div className="mb-4 flex-shrink-0 w-full sm:max-w-md relative">
        <HiOutlineSearch
          size={15}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#76777d] pointer-events-none"
        />
          <input
            type="text"
            placeholder="Search by name, email or phone…"
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-[#c6c6cd] rounded-xl text-[14px] placeholder-[#9b9ea4] outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] transition-all shadow-sm"
          />
      </div>

      {/* ── Table ────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-[#c6c6cd] shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">

        <div className="flex-1 overflow-auto [scrollbar-width:thin] [scrollbar-color:#c6c6cd_transparent]">
          <div className="min-w-[800px] flex flex-col min-h-full">
            {/* Table header */}
            <div className="grid grid-cols-[2.5fr_2fr_1.5fr_1.2fr_1fr] px-6 py-3 bg-[#eaf7ef] border-b border-[#c6c6cd] sticky top-0 z-10">
              {['Customer', 'Email', 'Phone', 'Registered', 'Orders'].map(h => (
                <span key={h} className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d]">
                  {h}
                </span>
              ))}
            </div>

            {/* Rows Container */}
            <div className="flex-1 flex flex-col divide-y divide-[#e6e8ea]">

              {/* Loading */}
              {loading && (
                <div className="flex flex-col items-center justify-center py-16 text-[#76777d]">
                  <div className="w-6 h-6 border-2 border-[#2db465] border-t-transparent rounded-full animate-spin mb-3" />
                  <p className="text-[14px]">Loading customers…</p>
                </div>
              )}

              {/* Error */}
              {!loading && error && (
                <div className="flex flex-col items-center justify-center py-16">
                  <p className="text-[14px] text-red-500 mb-2">{error}</p>
                  <button
                    onClick={fetchCustomers}
                    className="text-[13px] text-[#2db465] font-semibold underline underline-offset-2"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Empty */}
              {!loading && !error && customers.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-[#76777d]">
                  <HiOutlineSearch size={32} className="mb-2 text-[#c6c6cd]" />
                  <p className="text-[14px] font-medium">No customers found.</p>
                  <p className="text-[12px] mt-1 text-[#9b9ea4]">
                    Try a different name, email, or phone number.
                  </p>
                </div>
              )}

              {/* Data rows */}
              {!loading && !error && customers.map((c, idx) => (
                <div
                  key={c.id}
                  onClick={() => openDrawer(c, idx)}
                  className="grid grid-cols-[2.5fr_2fr_1.5fr_1.2fr_1fr] items-center px-6 py-3.5 hover:bg-[#f2fbf6] transition-colors cursor-pointer group"
                >
                  {/* Customer — avatar + name + id + status dot */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[13px] font-bold text-white flex-shrink-0"
                      style={{ backgroundColor: c.avatarColor }}
                    >
                      {getInitials(c.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[14px] font-semibold text-[#191c1e] truncate group-hover:text-[#2db465] transition-colors">
                          {c.name}
                        </p>
                        <span
                          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${c.active ? 'bg-[#22c55e]' : 'bg-[#c6c6cd]'
                            }`}
                        />
                      </div>
                      <p className="text-[11px] text-[#76777d] font-mono">#{c.displayId}</p>
                    </div>
                  </div>

                  {/* Email */}
                  <p className="text-[13px] text-[#45464d] truncate pr-4">{c.email}</p>

                  {/* Phone */}
                  <p className="text-[13px] text-[#45464d] font-mono">{c.phone}</p>

                  {/* Registered on */}
                  <p className="text-[13px] text-[#45464d]">{c.registeredOn}</p>

                  {/* Orders count */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[14px] font-semibold text-[#191c1e]">{c.orders}</span>
                    <span className="text-[11px] text-[#9b9ea4]">orders</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 bg-[#eaf7ef] border-t border-[#c6c6cd] flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-0 flex-shrink-0">
          <p className="text-[13px] text-[#76777d] text-center sm:text-left">
            {loading ? 'Loading…' : (
              <>
                Showing{' '}
                <span className="font-semibold text-[#191c1e]">
                  {customers.length === 0 ? 0 : (currentPage - 1) * pagination.pageSize + 1}–{Math.min(currentPage * pagination.pageSize, pagination.total)}
                </span>{' '}
                of <span className="font-semibold text-[#191c1e]">{pagination.total}</span> customers
              </>
            )}
          </p>
          {pagination.totalPages > 1 && (
            <div className="flex flex-wrap justify-center items-center gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] disabled:opacity-40 text-[#76777d] transition-colors cursor-pointer"
              >
                <MdOutlineKeyboardArrowLeft size={20} />
              </button>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setCurrentPage(p)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-[13px] font-semibold transition-colors ${p === currentPage ? 'bg-[#1a4d2e] text-white' : 'hover:bg-[#e6e8ea] text-[#191c1e] cursor-pointer'}`}>
                  {p}
                </button>
              ))}
              <button
                disabled={currentPage === pagination.totalPages}
                onClick={() => setCurrentPage(p => Math.min(p + 1, pagination.totalPages))}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] disabled:opacity-40 text-[#76777d] transition-colors cursor-pointer"
              >
                <MdOutlineKeyboardArrowRight size={20} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Customer detail drawer ────────────────────────────────── */}
      <CustomerDetails
        customer={selected}
        isOpen={drawerOpen}
        avatarIndex={selectedIdx}
        onClose={closeDrawer}
        onToggleStatus={handleToggleStatus}
      />
    </div>
  );
}
