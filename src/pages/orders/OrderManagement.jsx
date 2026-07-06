import { useState, useRef, useEffect, useCallback } from 'react';
import { MdOutlineKeyboardArrowRight, MdOutlineKeyboardArrowLeft } from 'react-icons/md';
import { HiOutlineSearch } from 'react-icons/hi';
import { ChevronDown } from 'lucide-react';
import OrderDetail from '../../components/OrderdetailComponet/Orderdetail';
import useDashboardSocket from '../../services/socketService/useDashboardSocket';
import {
  getAllOrders,
  getOrdersByStore,
  getOrdersByStatus,
  getOrdersLast7Days,
  getOrdersThisMonth,
  getOrdersByDateRange,
  updateOrderStatus,
} from '../../services/orderService';

// ── Status badge config ───────────────────────────────────────────────────────
const STATUS_STYLES = {
  Pending: { bg: '#FFF7ED', text: '#9A3412' },
  Packed: { bg: '#F5F3FF', text: '#5B21B6' },
  'Out for Delivery': { bg: '#F0F9FF', text: '#075985' },
  Delivered: { bg: '#F0FDF4', text: '#166534' },
  Returned: { bg: '#F8FAFC', text: '#475569' },
  Refunded: { bg: '#FDF4FF', text: '#86198F' },
  Cancelled: { bg: '#FEF2F2', text: '#991B1B' },
};

// Display status → backend status for filter API calls
const DISPLAY_TO_BACKEND = {
  Pending: 'pending_zoho_sync',
  Packed: 'packed',
  'Out for Delivery': 'out_for_delivery',
  Delivered: 'delivered',
  Returned: 'returned',
  Refunded: 'refunded',
  Cancelled: 'cancelled',
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const getInitials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

const AVATAR_COLORS = [
  '#3b82f6', // blue
  '#8b5cf6', // purple
  '#ef4444', // red
  '#10b981', // green
  '#f59e0b', // orange
  '#ec4899', // pink
];

const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '—'
    : d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
};

// ── Map raw API order → display shape ─────────────────────────────────────────
const mapOrder = (raw) => {
  const displayStatus = raw.display_status || 'Pending';
  const style = STATUS_STYLES[displayStatus] ?? { bg: '#F2F4F6', text: '#45464D' };
  const currency = raw.currency || 'AED';
  return {
    id: raw.order_code,
    order_code: raw.order_code,
    order_id: raw.order_id,
    name: raw.customer_name || 'Unknown Customer',
    email: raw.customer_email || '—',
    initials: getInitials(raw.customer_name),
    store: raw.store_name || '—',
    store_id: raw.store_id ?? null,
    date: fmtDate(raw.created_at),
    currency,
    total: `${currency} ${parseFloat(raw.total || 0).toFixed(2)}`,
    subtotal: `${currency} ${parseFloat(raw.subtotal || raw.total || 0).toFixed(2)}`,
    tax: `${currency} ${parseFloat(raw.tax || 0).toFixed(2)}`,
    shipping: raw.shipping_fee != null ? `${currency} ${parseFloat(raw.shipping_fee).toFixed(2)}` : 'FREE',
    status: displayStatus,
    internal_status: raw.status,
    statusBg: style.bg,
    statusText: style.text,
    payment_method: raw.payment_method || '—',
    payment_status: raw.payment_status || '—',
    items: [],
    items_count: raw.items_count || 0,
  };
};

// ── Component ─────────────────────────────────────────────────────────────────
export default function OrderManagement() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ pageSize: 20, total: 0, totalPages: 1 });

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [storeFilter, setStoreFilter] = useState('All Stores');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateRangeType, setDateRangeType] = useState('All Time');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  // Store name → id map (populated as orders arrive)
  const storeIdMapRef = useRef({});
  const [storeOptions, setStoreOptions] = useState([]);

  // Drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const base = {
        page: currentPage,
        search: searchQuery.trim() || undefined,
      };

      const hasStore = storeFilter !== 'All Stores';
      const hasStatus = statusFilter !== 'All';
      const backendStatus = hasStatus ? (DISPLAY_TO_BACKEND[statusFilter] ?? statusFilter) : undefined;
      const statusParam = hasStatus ? { status: backendStatus } : {};

      let data;

      if (hasStore) {
        const storeId = storeIdMapRef.current[storeFilter];
        const extra = { ...base, ...statusParam };
        if (dateRangeType === '7days') extra.period = '7days';
        if (dateRangeType === 'thisMonth') extra.period = 'this_month';
        if (dateRangeType === 'custom') {
          if (customStart) extra.date_from = customStart;
          if (customEnd) extra.date_to = customEnd;
        }
        data = storeId != null
          ? await getOrdersByStore(storeId, extra)
          : await getAllOrders({ ...extra, store: storeFilter });

      } else if (dateRangeType === '7days') {
        data = await getOrdersLast7Days({ ...base, ...statusParam });

      } else if (dateRangeType === 'thisMonth') {
        data = await getOrdersThisMonth({ ...base, ...statusParam });

      } else if (dateRangeType === 'custom' && customStart) {
        data = await getOrdersByDateRange(customStart, customEnd, { ...base, ...statusParam });

      } else if (hasStatus) {
        data = await getOrdersByStatus(backendStatus, base);

      } else {
        data = await getAllOrders(base);
      }

      const mapped = (data.results ?? []).map(mapOrder);

      // Client-side status filter (backend may group display statuses)
      const filtered = hasStatus
        ? mapped.filter(o => o.status === statusFilter)
        : mapped;

      // Apply client-side pagination to ensure the UI can page through the mock data
      const PAGE_SIZE = 10;
      const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

      setOrders(paginated);
      setPagination({
        pageSize: PAGE_SIZE,
        total: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)),
      });

      // Update store options as new stores appear
      let hasNew = false;
      mapped.forEach(o => {
        if (o.store && o.store_id != null && !(o.store in storeIdMapRef.current)) {
          storeIdMapRef.current[o.store] = o.store_id;
          hasNew = true;
        }
      });
      if (hasNew) setStoreOptions(Object.keys(storeIdMapRef.current).sort());

    } catch (err) {
      console.error('[OrderManagement] fetch failed:', err?.response?.status, err?.message);
      setError('Failed to load orders. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchQuery, storeFilter, statusFilter, dateRangeType, customStart, customEnd]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  // Reset page when filters change
  useEffect(() => { setCurrentPage(1); }, [searchQuery, storeFilter, statusFilter, dateRangeType, customStart, customEnd]);

  // ── WebSocket: re-fetch orders when backend signals orders list is stale ─────
  const handleSocketMessage = useCallback((data) => {
    const refresh = data.refresh ?? [];
    if (refresh.includes('orders.list')) {
      console.log(`[WS] ${data.event} → re-fetching orders list`);
      fetchOrders();
    }
  }, [fetchOrders]);

  useDashboardSocket(handleSocketMessage);

  // ── Status update from drawer ─────────────────────────────────────────────
  const handleStatusUpdate = useCallback(async (orderId, newStatus) => {
    try {
      await updateOrderStatus(orderId, { status: newStatus });
      const style = STATUS_STYLES[newStatus] ?? { bg: '#F2F4F6', text: '#45464D' };
      setOrders(prev => prev.map(o =>
        o.order_id === orderId
          ? { ...o, status: newStatus, statusBg: style.bg, statusText: style.text }
          : o
      ));
      setActiveOrder(prev =>
        prev?.order_id === orderId ? { ...prev, status: newStatus } : prev
      );
    } catch (err) {
      console.error('[OrderManagement] status update failed:', err);
    }
  }, []);

  // ── Clear filters ─────────────────────────────────────────────────────────
  const clearFilters = () => {
    setSearchQuery('');
    setStoreFilter('All Stores');
    setStatusFilter('All');
    setDateRangeType('All Time');
    setCustomStart('');
    setCustomEnd('');
  };

  const hasActiveFilters =
    searchQuery || storeFilter !== 'All Stores' ||
    statusFilter !== 'All' || dateRangeType !== 'All Time';

  return (
    <div className="p-4 sm:p-6 flex flex-col h-full font-['Inter'] text-[#191c1e] antialiased overflow-hidden">

      {/* ── Filter bar ───────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 mb-4 flex-shrink-0">
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 items-start sm:items-end">

          {/* Search */}
          <div className="w-full sm:w-auto sm:flex-1 min-w-0 sm:min-w-[220px]">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">
              Search
            </label>
            <div className="relative">
              <HiOutlineSearch size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Customer name, email or order number…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-emerald-200 rounded-lg text-[13px] bg-slate-50/40 focus:bg-white outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] transition-all"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            {/* Store */}
            <div className="w-full sm:w-auto">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">
                Store
              </label>
              <div className="relative">
                <select
                  value={storeFilter}
                  onChange={e => setStoreFilter(e.target.value)}
                  className="w-full border border-emerald-200 rounded-lg pl-3 pr-8 py-2 text-[13px] bg-slate-50/40 focus:bg-white outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] min-w-0 sm:min-w-[140px] appearance-none transition-all cursor-pointer"
                >
                  <option value="All Stores">All Stores</option>
                  {storeOptions.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Status */}
            <div className="w-full sm:w-auto">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">
                Status
              </label>
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="w-full border border-emerald-200 rounded-lg pl-3 pr-8 py-2 text-[13px] bg-slate-50/40 focus:bg-white outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] min-w-0 sm:min-w-[150px] appearance-none transition-all cursor-pointer"
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Packed">Packed</option>
                  <option value="Out for Delivery">Out for Delivery</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Date Range */}
            <div className="w-full sm:w-auto">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">
                Date Range
              </label>
              <div className="relative">
                <select
                  value={dateRangeType}
                  onChange={e => setDateRangeType(e.target.value)}
                  className="w-full border border-emerald-200 rounded-lg pl-3 pr-8 py-2 text-[13px] bg-slate-50/40 focus:bg-white outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] min-w-0 sm:min-w-[140px] appearance-none transition-all cursor-pointer"
                >
                  <option value="All Time">All Time</option>
                  <option value="7days">Last 7 Days</option>
                  <option value="thisMonth">This Month</option>
                  <option value="custom">Custom Dates</option>
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Clear */}
          {hasActiveFilters && (
            <div className="w-full sm:w-auto sm:self-end mt-1 sm:mt-0">
              <button
                onClick={clearFilters}
                className="w-full sm:w-auto px-4 py-2 text-[13px] font-semibold text-slate-500 border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-700 transition-colors"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Custom date pickers */}
        {dateRangeType === 'custom' && (
          <div className="flex flex-col sm:flex-row gap-3 mt-3 pt-3 border-t border-[#e6e8ea]">
            <div className="flex-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">From</label>
              <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)}
                className="w-full border border-emerald-200 rounded-lg px-3 py-2 text-[13px] bg-slate-50/40 focus:bg-white outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] transition-all" />
            </div>
            <div className="flex-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">To</label>
              <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)}
                className="w-full border border-emerald-200 rounded-lg px-3 py-2 text-[13px] bg-slate-50/40 focus:bg-white outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] transition-all" />
            </div>
          </div>
        )}

      </div>

      {/* ── Table ────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-[#c6c6cd] shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">

        <div className="flex-1 overflow-auto [scrollbar-width:thin] [scrollbar-color:#c6c6cd_transparent]">
          <table className="w-full text-left border-collapse whitespace-nowrap min-w-[800px]">
            <thead className="bg-[#eaf7ef] border-b border-[#c6c6cd] sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="px-6 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#76777d] w-28">Order No.</th>
                <th className="px-6 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#76777d]">Customer</th>
                <th className="px-6 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#76777d] w-32">Store</th>
                <th className="px-6 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#76777d] w-32">Date</th>
                <th className="px-6 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#76777d] w-28">Total</th>
                <th className="px-6 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#76777d] w-36">Status</th>
                <th className="px-6 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#76777d] text-right w-28 pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e6e8ea]">

              {/* Loading */}
              {loading && (
                <tr><td colSpan="7" className="text-center py-14">
                  <div className="flex flex-col items-center gap-3 text-[#76777d]">
                    <div className="w-6 h-6 border-2 border-[#2db465] border-t-transparent rounded-full animate-spin" />
                    <span className="text-[14px]">Loading orders…</span>
                  </div>
                </td></tr>
              )}

              {/* Error */}
              {!loading && error && (
                <tr><td colSpan="7" className="text-center py-12">
                  <p className="text-[14px] text-red-500 mb-2">{error}</p>
                  <button onClick={fetchOrders} className="text-[13px] text-[#2db465] font-semibold underline underline-offset-2">Retry</button>
                </td></tr>
              )}

              {/* Empty */}
              {!loading && !error && orders.length === 0 && (
                <tr><td colSpan="7" className="text-center py-14 text-[14px] text-[#76777d]">
                  No orders match the current filters.
                </td></tr>
              )}

              {/* Data rows */}
              {!loading && !error && orders.map((order, idx) => {
                const avatarColor = AVATAR_COLORS[idx % AVATAR_COLORS.length];
                return (
                  <tr key={order.order_id ?? idx}
                    className="hover:bg-[#f2fbf6] transition-colors group cursor-pointer"
                    onClick={() => { setActiveOrder(order); setIsDrawerOpen(true); }}
                  >
                    {/* Order No. */}
                    <td className="px-6 py-3 w-28">
                      <span className="font-mono text-[13px] font-semibold text-[#191c1e]">{order.id}</span>
                    </td>

                    {/* Customer */}
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-[13px] font-bold flex-shrink-0 text-white"
                          style={{ backgroundColor: avatarColor }}>
                          {order.initials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#191c1e] truncate group-hover:text-[#2db465] transition-colors">{order.name}</p>
                          <p className="text-[11px] text-[#76777d] truncate">{order.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Store */}
                    <td className="px-6 py-3 w-32">
                      <p className="text-[13px] text-[#45464d] truncate">{order.store}</p>
                    </td>

                    {/* Date */}
                    <td className="px-6 py-3 w-32">
                      <p className="text-[13px] text-[#45464d]">{order.date}</p>
                    </td>

                    {/* Total */}
                    <td className="px-6 py-3 w-28">
                      <p className="text-[13px] font-semibold text-[#191c1e]">{order.total}</p>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-3 w-36">
                      <span
                        className="inline-flex items-center px-2.5 py-[3px] rounded-full text-[11px] font-semibold whitespace-nowrap"
                        style={{ backgroundColor: order.statusBg, color: order.statusText }}
                      >
                        {order.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-3 w-28 text-right pr-6">
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); setActiveOrder(order); setIsDrawerOpen(true); }}
                        className="text-[#2db465] text-[13px] font-semibold hover:underline underline-offset-4"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination footer */}
        <div className="px-4 sm:px-6 py-3 bg-[#eaf7ef] border-t border-[#c6c6cd] flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-0 flex-shrink-0">
          <p className="text-[13px] text-[#76777d] text-center sm:text-left">
            {loading ? 'Loading…' : (
              <>
                Showing{' '}
                <span className="font-semibold text-[#191c1e]">
                  {orders.length === 0 ? 0 : (currentPage - 1) * pagination.pageSize + 1}–{Math.min(currentPage * pagination.pageSize, pagination.total)}
                </span>{' '}
                of <span className="font-semibold text-[#191c1e]">{pagination.total}</span> orders
              </>
            )}
          </p>
          {pagination.totalPages > 1 && (
            <div className="flex flex-wrap justify-center items-center gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] disabled:opacity-40 text-[#76777d] transition-colors"
              >
                <MdOutlineKeyboardArrowLeft size={20} />
              </button>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setCurrentPage(p)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-[13px] font-semibold transition-colors ${p === currentPage ? 'bg-[#1a4d2e] text-white' : 'hover:bg-[#e6e8ea] text-[#191c1e]'}`}>
                  {p}
                </button>
              ))}
              <button
                disabled={currentPage === pagination.totalPages}
                onClick={() => setCurrentPage(p => Math.min(p + 1, pagination.totalPages))}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] disabled:opacity-40 text-[#76777d] transition-colors"
              >
                <MdOutlineKeyboardArrowRight size={20} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Order detail drawer ───────────────────────────────────── */}
      <div
        className={`fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${isDrawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsDrawerOpen(false)}
      >
        <div
          className={`absolute right-0 top-0 h-full w-full max-w-4xl bg-white shadow-2xl transform transition-transform duration-300 ${isDrawerOpen ? 'translate-x-0' : 'translate-x-full'}`}
          onClick={e => e.stopPropagation()}
        >
          {activeOrder && (
            <div className="h-full flex flex-col">
              <OrderDetail
                order={activeOrder}
                onClose={() => setIsDrawerOpen(false)}
                onStatusChange={handleStatusUpdate}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
