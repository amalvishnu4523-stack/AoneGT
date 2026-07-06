import { useState, useEffect, useCallback } from 'react';
import { MdOutlineKeyboardReturn, MdOutlineKeyboardArrowLeft, MdOutlineKeyboardArrowRight } from 'react-icons/md';
import { HiOutlineSearch } from 'react-icons/hi';
import { ChevronDown } from 'lucide-react';
import { getAllReturns, getReturnsByStatus, searchReturns } from '../../services/returnService';
import ReturnDetails from '../../components/returndetailsComponent/ReturnDetails';
import useDashboardSocket from '../../services/socketService/useDashboardSocket';

// ── Status config — keyed by API status value (lowercase) ─────────────────────
const STATUS_CONFIG = {
  pending: { bg: '#FFF7ED', text: '#9A3412', label: 'Pending' },
  approved: { bg: '#F0FDF4', text: '#166534', label: 'Approved' },
  rejected: { bg: '#FEF2F2', text: '#991B1B', label: 'Rejected' },
  completed: { bg: '#EFF6FF', text: '#1E40AF', label: 'Completed' },
  synced: { bg: '#F5F3FF', text: '#5B21B6', label: 'Synced' },
  refunded: { bg: '#FDF4FF', text: '#86198F', label: 'Refunded' },
};

const getStatusStyle = (s) =>
  STATUS_CONFIG[s?.toLowerCase()] ?? { bg: '#F2F4F6', text: '#45464D', label: s ?? '—' };

// Filter options — values must match API status param
const STATUS_OPTIONS = [
  { value: 'All', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'completed', label: 'Completed' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
const getInitials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

const AVATAR_COLORS = ['#3B82F6', '#8B5CF6', '#EF4444', '#10B981', '#F59E0B', '#EC4899', '#06B6D4'];

const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
};

// ── Map raw API row to display shape ──────────────────────────────────────────
// Confirmed field names from real API response:
// { return_id, order_code, customer_name, customer_email, status, status_label,
//   return_reason_label, lines_count, items: [{name,quantity}], created_at }
const mapReturn = (raw, idx) => ({
  id: raw.return_id,
  returnId: raw.return_id,
  customerName: raw.customer_name ?? '—',
  customerEmail: raw.customer_email ?? '—',
  orderNumber: raw.order_code ?? '—',
  orderId: raw.order_id,
  // Items: prefer actual items array, fall back to lines_count
  itemsSummary: (() => {
    const items = raw.items ?? [];
    if (items.length > 0) {
      const names = items.slice(0, 2).map(i => i.name ?? 'Item');
      const extra = items.length > 2 ? ` +${items.length - 2} more` : '';
      return names.join(', ') + extra;
    }
    if (raw.lines_count != null) {
      return `${raw.lines_count} item${raw.lines_count !== 1 ? 's' : ''}`;
    }
    return '—';
  })(),
  status: raw.status ?? 'pending',
  statusLabel: raw.status_label ?? raw.status ?? '—',
  requestedOn: fmtDate(raw.created_at),
  reason: raw.return_reason_label ?? raw.return_reason ?? '—',
  refundAmount: raw.refund_amount ? `₹ ${parseFloat(raw.refund_amount).toLocaleString()}` : '—',
  storeName: raw.store_name ?? '—',
  avatarColor: AVATAR_COLORS[idx % AVATAR_COLORS.length],
});

// ── Component ─────────────────────────────────────────────────────────────────
export default function ReturnManagement() {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateRangeType, setDateRangeType] = useState('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [search, setSearch] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const PAGE_SIZE = 20;

  // Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeReturn, setActiveReturn] = useState(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const openDrawer = (row, idx) => { setActiveReturn(row); setActiveIdx(idx); setDrawerOpen(true); };
  const closeDrawer = () => {
    setDrawerOpen(false);
    setTimeout(() => setActiveReturn(null), 300);
  };

  // Sync status change from drawer back to list
  const handleStatusChange = (returnId, newStatus) => {
    setReturns(prev => prev.map(r =>
      r.id === returnId
        ? { ...r, status: newStatus.toLowerCase(), statusLabel: newStatus }
        : r
    ));
    setActiveReturn(prev =>
      prev?.id === returnId
        ? { ...prev, status: newStatus.toLowerCase(), statusLabel: newStatus }
        : prev
    );
  };

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchReturns = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const today = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

      let dateFrom = '';
      let dateTo = '';
      if (dateRangeType === '7days') {
        const d = new Date(today); d.setDate(d.getDate() - 7);
        dateFrom = iso(d); dateTo = iso(today);
      } else if (dateRangeType === 'month') {
        dateFrom = iso(new Date(today.getFullYear(), today.getMonth(), 1));
        dateTo = iso(today);
      } else if (dateRangeType === 'custom') {
        dateFrom = customFrom;
        dateTo = customTo;
      }

      const baseParams = {
        page: currentPage,
        page_size: PAGE_SIZE,
        ...(dateFrom && { date_from: dateFrom }),
        ...(dateTo && { date_to: dateTo }),
      };

      const hasStatus = statusFilter !== 'All';
      const hasSearch = search.trim().length > 0;

      let data;
      if (hasSearch && hasStatus) {
        data = await getAllReturns({ ...baseParams, status: statusFilter, search: search.trim() });
      } else if (hasSearch) {
        data = await searchReturns(search.trim(), baseParams);
      } else if (hasStatus) {
        data = await getReturnsByStatus(statusFilter, baseParams);
      } else {
        data = await getAllReturns(baseParams);
      }

      // API response: { page, page_size, total, total_pages, results: [...] }
      const results = data?.results ?? [];
      setReturns(results.map(mapReturn));
      setTotal(data?.total ?? results.length);
      setTotalPages(data?.total_pages ?? 1);
    } catch (err) {
      console.error('[ReturnManagement] fetch failed:', err?.response?.status, err?.message);
      setError('Failed to load returns. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, dateRangeType, customFrom, customTo, currentPage]);

  useEffect(() => { fetchReturns(); }, [fetchReturns]);
  useEffect(() => { setCurrentPage(1); }, [statusFilter, search, dateRangeType, customFrom, customTo]);

  // ── WebSocket: re-fetch returns when backend signals list is stale ─────────
  const handleSocketMessage = useCallback((data) => {
    const refresh = data.refresh ?? [];
    if (refresh.includes('returns.list')) {
      console.log(`[WS] ${data.event} → re-fetching returns list`);
      fetchReturns();
    }
  }, [fetchReturns]);

  useDashboardSocket(handleSocketMessage);

  // Client-side search fallback (instant feedback while API responds)
  const filtered = search.trim()
    ? returns.filter(r => {
      const q = search.toLowerCase();
      return (
        r.customerName.toLowerCase().includes(q) ||
        r.customerEmail.toLowerCase().includes(q) ||
        r.orderNumber.toLowerCase().includes(q)
      );
    })
    : returns;

  const clearFilters = () => { setStatusFilter('All'); setDateRangeType('all'); setCustomFrom(''); setCustomTo(''); setSearch(''); };
  const hasActive = statusFilter !== 'All' || dateRangeType !== 'all' || search;

  return (
    <div className="p-4 sm:p-6 h-full overflow-hidden flex flex-col font-['Inter'] bg-[#f2f4f6] text-[#191c1e] antialiased">

      {/* ── Filter bar ───────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 mb-4 flex-shrink-0">
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 items-start sm:items-end">

          {/* Search */}
          <div className="w-full sm:w-auto sm:flex-1 min-w-0 sm:min-w-[200px]">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">
              Search
            </label>
            <div className="relative">
              <HiOutlineSearch size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Customer name, email, order number…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-emerald-200 rounded-lg text-[13px] bg-slate-50/40 focus:bg-white outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] transition-all"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            {/* Status */}
            <div className="w-full sm:w-auto">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">
                Status
              </label>
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="w-full border border-emerald-200 rounded-lg pl-3 pr-8 py-2 text-[13px] bg-slate-50/40 focus:bg-white outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] min-w-0 sm:min-w-[140px] appearance-none transition-all cursor-pointer"
                >
                  {STATUS_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Date Range dropdown */}
            <div className="w-full sm:w-auto">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">
                Date Range
              </label>
              <div className="relative">
                <select
                  value={dateRangeType}
                  onChange={e => setDateRangeType(e.target.value)}
                  className="w-full border border-emerald-200 rounded-lg pl-3 pr-8 py-2 text-[13px] bg-slate-50/40 focus:bg-white outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] min-w-0 sm:min-w-[160px] appearance-none transition-all cursor-pointer"
                >
                  <option value="all">All Time</option>
                  <option value="7days">Last 7 Days</option>
                  <option value="month">This Month</option>
                  <option value="custom">Custom Dates</option>
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Custom date pickers — only shown when Custom Dates is selected */}
          {dateRangeType === 'custom' && (
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <div className="w-full sm:w-auto">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">From</label>
                <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)}
                  className="w-full border border-emerald-200 rounded-lg px-3 py-2 text-[13px] bg-slate-50/40 focus:bg-white outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] transition-all" />
              </div>
              <div className="w-full sm:w-auto">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 block">To</label>
                <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)}
                  className="w-full border border-emerald-200 rounded-lg px-3 py-2 text-[13px] bg-slate-50/40 focus:bg-white outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] transition-all" />
              </div>
            </div>
          )}

          {hasActive && (
            <div className="w-full sm:w-auto sm:self-end mt-1 sm:mt-0">
              <button onClick={clearFilters}
                className="w-full sm:w-auto px-4 py-2 text-[13px] font-semibold text-slate-500 border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-700 transition-colors">
                Clear
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Table ────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-[#c6c6cd] shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">

        <div className="flex-1 overflow-auto [scrollbar-width:thin] [scrollbar-color:#c6c6cd_transparent]">
          <div className="min-w-[900px] flex flex-col min-h-full">
            {/* Table header */}
            <div className="grid grid-cols-[2.5fr_1.5fr_2.5fr_1.5fr_1.5fr] px-6 py-3 bg-[#eaf7ef] border-b border-[#c6c6cd] sticky top-0 z-10">
              {['Customer', 'Order No.', 'Items Being Returned', 'Requested On', 'Status'].map(h => (
                <span key={h} className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d]">{h}</span>
              ))}
            </div>

            {/* Rows Container */}
            <div className="flex-1 flex flex-col divide-y divide-[#e6e8ea]">

          {/* Loading */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 text-[#76777d]">
              <div className="w-6 h-6 border-2 border-[#2db465] border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-[14px]">Loading returns…</p>
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="flex flex-col items-center justify-center py-16">
              <p className="text-[14px] text-red-500 mb-2">{error}</p>
              <button onClick={fetchReturns}
                className="text-[13px] text-[#2db465] font-semibold underline underline-offset-2">
                Retry
              </button>
            </div>
          )}

          {/* Empty */}
          {!loading && !error && filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-[#76777d]">
              <MdOutlineKeyboardReturn size={32} className="mb-2 text-[#c6c6cd]" />
              <p className="text-[14px] font-medium">No return requests found.</p>
              <p className="text-[12px] mt-1 text-[#9b9ea4]">Try adjusting your filters.</p>
            </div>
          )}

          {/* Data rows */}
          {!loading && !error && filtered.map((r, idx) => {
            const style = getStatusStyle(r.status);
            return (
              <div
                key={r.id}
                onClick={() => openDrawer(r, idx)}
                className="grid grid-cols-[2.5fr_1.5fr_2.5fr_1.5fr_1.5fr] items-center px-6 py-3.5 hover:bg-[#f2fbf6] transition-colors cursor-pointer group"
              >
                {/* Customer */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold text-white flex-shrink-0"
                    style={{ backgroundColor: r.avatarColor }}
                  >
                    {getInitials(r.customerName)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#191c1e] truncate group-hover:text-[#2db465] transition-colors">
                      {r.customerName}
                    </p>
                    <p className="text-[11px] text-[#76777d] truncate">{r.customerEmail}</p>
                  </div>
                </div>

                {/* Order number */}
                <p className="text-[13px] font-mono font-semibold text-[#2db465] truncate">
                  {r.orderNumber}
                </p>

                {/* Items being returned */}
                <div className="min-w-0 pr-3">
                  <p className="text-[13px] text-[#191c1e] truncate">{r.itemsSummary}</p>
                  {r.reason && r.reason !== '—' && (
                    <p className="text-[11px] text-[#76777d] truncate mt-0.5">
                      Reason: {r.reason}
                    </p>
                  )}
                </div>

                {/* Requested on */}
                <p className="text-[13px] text-[#45464d]">{r.requestedOn}</p>

                {/* Status badge */}
                <div>
                  <span
                    className="inline-flex items-center px-2.5 py-[3px] rounded-full text-[11px] font-semibold whitespace-nowrap"
                    style={{ backgroundColor: style.bg, color: style.text }}
                  >
                    {r.statusLabel}
                  </span>
                </div>
              </div>
            );
          })}
            </div>
          </div>
        </div>

        {/* Pagination footer */}
        <div className="px-4 sm:px-6 py-3 bg-[#eaf7ef] border-t border-[#c6c6cd] flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-0 flex-shrink-0">
          <p className="text-[13px] text-[#76777d] text-center sm:text-left">
            {loading ? 'Loading…' : (
              <>
                Showing{' '}
                <span className="font-semibold text-[#191c1e]">{filtered.length}</span>
                {' '}of{' '}
                <span className="font-semibold text-[#191c1e]">{total}</span>
                {' '}returns
              </>
            )}
          </p>

          {totalPages > 1 && (
            <div className="flex flex-wrap justify-center items-center gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] disabled:opacity-40 text-[#76777d] transition-colors"
              >
                <MdOutlineKeyboardArrowLeft size={20} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => setCurrentPage(p)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-[13px] font-semibold transition-colors ${p === currentPage ? 'bg-[#1a4d2e] text-white' : 'hover:bg-[#e6e8ea] text-[#191c1e]'
                    }`}
                >
                  {p}
                </button>
              ))}
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] disabled:opacity-40 text-[#76777d] transition-colors"
              >
                <MdOutlineKeyboardArrowRight size={20} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Return detail drawer */}
      <ReturnDetails
        returnRow={activeReturn}
        isOpen={drawerOpen}
        avatarIndex={activeIdx}
        onClose={closeDrawer}
        onStatusChange={handleStatusChange}
      />
    </div>
  );
}
