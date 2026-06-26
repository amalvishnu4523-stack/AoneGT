import { useState, useEffect, useCallback } from 'react';
import { HiOutlineSearch } from 'react-icons/hi';
import { MdOutlineKeyboardArrowLeft, MdOutlineKeyboardArrowRight } from 'react-icons/md';
import { getTransactions } from '../../services/transactionService';
import TransactionDetails from '../../components/Transactiondetailscomponent/TransactionDetails';

// ── Status styles ─────────────────────────────────────────────────────────────
const STATUS_STYLES = {
  success: { bg: '#F0FDF4', text: '#166534' },
  completed: { bg: '#F0FDF4', text: '#166534' },
  pending: { bg: '#FFF7ED', text: '#9A3412' },
  failed: { bg: '#FEF2F2', text: '#991B1B' },
  refunded: { bg: '#FDF4FF', text: '#86198F' },
  cancelled: { bg: '#FEF2F2', text: '#991B1B' },
};

const getStatusStyle = (s) =>
  STATUS_STYLES[s?.toLowerCase()] ?? { bg: '#F2F4F6', text: '#45464D' };

// Transaction type → display label
const KIND_LABELS = {
  gateway_payment: 'Payment',
  paylink_payment: 'Pay by Link',
  return_refund: 'Return Refund',
  prepaid_credit: 'Prepaid Credit',
  coupon_usage: 'Coupon Usage',
};

const KIND_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'gateway_payment', label: 'Payment' },
  { value: 'paylink_payment', label: 'Pay by Link' },
  { value: 'return_refund', label: 'Return Refund' },
  { value: 'prepaid_credit', label: 'Prepaid Credit' },
  { value: 'coupon_usage', label: 'Coupon Usage' },
];

const DIRECTION_OPTIONS = [
  { value: '', label: 'All Directions' },
  { value: 'credit', label: 'Credit' },
  { value: 'debit', label: 'Debit' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
const getInitials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

const AVATAR_COLORS = ['#3B82F6', '#8B5CF6', '#EF4444', '#10B981', '#F59E0B', '#EC4899', '#06B6D4'];

const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '—'
    : d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
};

// Map raw API transaction → display row
const mapTransaction = (raw, idx) => ({
  id: raw.id ?? raw.transaction_id,
  orderId: raw.order_id,
  orderCode: raw.order_code ?? raw.order ?? '—',
  customerName: raw.customer_name ?? '—',
  customerEmail: raw.customer_email ?? '—',
  kind: raw.kind ?? raw.transaction_type ?? '—',
  kindLabel: KIND_LABELS[raw.kind] ?? raw.kind_label ?? raw.kind ?? '—',
  direction: raw.direction ?? '—',
  amount: raw.amount ?? raw.amount_aed ?? 0,
  currency: raw.currency ?? 'AED',
  status: raw.status ?? '—',
  date: fmtDate(raw.created_at ?? raw.date),
  reference: raw.reference ?? raw.gateway_ref ?? '—',
  avatarColor: AVATAR_COLORS[idx % AVATAR_COLORS.length],
});

// ── Component ─────────────────────────────────────────────────────────────────
export default function TransactionManagement() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('');
  const [direction, setDirection] = useState('');
  const [dateRangeType, setDateRangeType] = useState('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const PAGE_SIZE = 20;

  // Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTransaction, setActiveTransaction] = useState(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const openDrawer = (t, idx) => { setActiveTransaction(t); setActiveIdx(idx); setDrawerOpen(true); };
  const closeDrawer = () => { setDrawerOpen(false); setTimeout(() => setActiveTransaction(null), 300); };

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Compute period param from date range type
      let period = '';
      if (dateRangeType === '7days') period = '7days';
      if (dateRangeType === 'thisMonth') period = 'this_month';

      const data = await getTransactions({
        kind,
        direction,
        period,
        page: currentPage,
        pageSize: PAGE_SIZE,
      });

      const results = data?.results ?? data?.transactions ?? data ?? [];
      setTransactions(Array.isArray(results) ? results.map(mapTransaction) : []);
      setTotal(data?.total ?? data?.count ?? (Array.isArray(results) ? results.length : 0));
      setTotalPages(data?.total_pages ?? Math.max(1, Math.ceil((data?.count ?? results.length) / PAGE_SIZE)));
    } catch (err) {
      console.error('[Transactions] fetch failed:', err?.response?.status);
      setError('Failed to load transactions. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [kind, direction, dateRangeType, currentPage]);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);
  useEffect(() => { setCurrentPage(1); }, [kind, direction, dateRangeType, customFrom, customTo, search]);

  // Client-side search
  const filtered = search.trim()
    ? transactions.filter(t => {
      const q = search.toLowerCase();
      return (
        t.orderCode.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        t.customerEmail.toLowerCase().includes(q)
      );
    })
    : transactions;

  const clearFilters = () => {
    setSearch(''); setKind(''); setDirection('');
    setDateRangeType('all'); setCustomFrom(''); setCustomTo('');
  };
  const hasActive = search || kind || direction || dateRangeType !== 'all';

  return (
    <div className="p-4 sm:p-6 h-full overflow-hidden flex flex-col font-['Inter'] bg-[#f2f4f6] text-[#191c1e] antialiased">

      {/* ── Filter bar ───────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-[#c6c6cd] shadow-sm p-4 mb-4 flex-shrink-0">
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 items-start sm:items-end">

          {/* Search */}
          <div className="w-full sm:flex-1 sm:min-w-[220px]">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">Search</label>
            <div className="relative">
              <HiOutlineSearch size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#76777d] pointer-events-none" />
              <input
                type="text"
                placeholder="Order number or customer name…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-[#c6c6cd] rounded-lg text-[13px] outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] transition-all"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            {/* Transaction type */}
            <div className="w-full sm:w-auto">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">Type</label>
              <select value={kind} onChange={e => setKind(e.target.value)}
                className="w-full sm:w-auto border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] bg-white outline-none focus:border-[#2db465] sm:min-w-[150px]">
                {KIND_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>

            {/* Direction */}
            <div className="w-full sm:w-auto">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">Direction</label>
              <select value={direction} onChange={e => setDirection(e.target.value)}
                className="w-full sm:w-auto border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] bg-white outline-none focus:border-[#2db465] sm:min-w-[140px]">
                {DIRECTION_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>

            {/* Date range */}
            <div className="w-full sm:w-auto">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">Date Range</label>
              <select value={dateRangeType} onChange={e => setDateRangeType(e.target.value)}
                className="w-full sm:w-auto border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] bg-white outline-none focus:border-[#2db465] sm:min-w-[140px]">
                <option value="all">All Time</option>
                <option value="7days">Last 7 Days</option>
                <option value="thisMonth">This Month</option>
                <option value="custom">Custom Dates</option>
              </select>
            </div>
          </div>

          {hasActive && (
            <div className="w-full sm:w-auto mt-1 sm:mt-0 sm:self-end">
              <button onClick={clearFilters}
                className="w-full sm:w-auto px-4 py-2 text-[13px] font-semibold text-[#76777d] border border-[#c6c6cd] rounded-lg hover:bg-[#f2f4f6] transition-colors">
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Custom date pickers */}
        {dateRangeType === 'custom' && (
          <div className="flex flex-col sm:flex-row gap-3 mt-3 pt-3 border-t border-[#e6e8ea]">
            <div className="flex-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">From</label>
              <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)}
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#2db465]" />
            </div>
            <div className="flex-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">To</label>
              <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)}
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#2db465]" />
            </div>
          </div>
        )}
      </div>

      {/* ── Table ────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-[#c6c6cd] shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">

        <div className="flex-1 overflow-auto [scrollbar-width:thin] [scrollbar-color:#c6c6cd_transparent]">
          <div className="min-w-[900px] flex flex-col min-h-full">
            {/* Header */}
            <div className="grid grid-cols-[2.5fr_1.5fr_1.5fr_1.2fr_1.2fr_1.2fr] px-6 py-3 bg-[#eaf7ef] border-b border-[#c6c6cd] flex-shrink-0 sticky top-0 z-10">
              {['Customer', 'Order No.', 'Type', 'Amount', 'Date', 'Status'].map(h => (
                <span key={h} className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d]">{h}</span>
              ))}
            </div>

            {/* Rows */}
            <div className="flex-1 divide-y divide-[#e6e8ea] bg-white">

              {loading && (
                <div className="flex flex-col items-center justify-center py-16 text-[#76777d]">
                  <div className="w-6 h-6 border-2 border-[#2db465] border-t-transparent rounded-full animate-spin mb-3" />
                  <p className="text-[14px]">Loading transactions…</p>
                </div>
              )}

              {!loading && error && (
                <div className="flex flex-col items-center justify-center py-16">
                  <p className="text-[14px] text-red-500 mb-2">{error}</p>
                  <button onClick={fetchTransactions} className="text-[13px] text-[#2db465] font-semibold underline underline-offset-2">Retry</button>
                </div>
              )}

              {!loading && !error && filtered.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-[#76777d]">
                  <HiOutlineSearch size={32} className="mb-2 text-[#c6c6cd]" />
                  <p className="text-[14px] font-medium">No transactions found.</p>
                  <p className="text-[12px] mt-1 text-[#9b9ea4]">Try adjusting your filters.</p>
                </div>
              )}

              {!loading && !error && filtered.map((t, idx) => {
                const style = getStatusStyle(t.status);
                return (
                  <div key={t.id ?? idx}
                    onClick={() => openDrawer(t, idx)}
                    className="grid grid-cols-[2.5fr_1.5fr_1.5fr_1.2fr_1.2fr_1.2fr] items-center px-6 py-3.5 hover:bg-[#f2fbf6] transition-colors cursor-pointer group">

                    {/* Customer */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold text-white flex-shrink-0"
                        style={{ backgroundColor: t.avatarColor }}>
                        {getInitials(t.customerName)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#191c1e] truncate group-hover:text-[#2db465] transition-colors">{t.customerName}</p>
                        <p className="text-[11px] text-[#76777d] truncate">{t.customerEmail}</p>
                      </div>
                    </div>

                    {/* Order No. */}
                    <p className="text-[13px] font-mono font-semibold text-[#191c1e] truncate">{t.orderCode}</p>

                    {/* Type */}
                    <p className="text-[12px] font-semibold text-[#191c1e]">{t.kindLabel}</p>

                    {/* Amount */}
                    <p className={`text-[13px] font-bold ${t.direction === 'credit' ? 'text-green-600' : t.direction === 'debit' ? 'text-red-600' : 'text-[#191c1e]'}`}>
                      {t.direction === 'credit' ? '+' : t.direction === 'debit' ? '-' : ''}
                      {t.currency} {parseFloat(t.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>

                    {/* Date */}
                    <p className="text-[13px] text-[#45464d]">{t.date}</p>

                    {/* Status — show direction badge here */}
                    <div>
                      {t.direction && t.direction !== '—'
                        ? <span className={`inline-flex items-center px-2.5 py-[3px] rounded-full text-[11px] font-semibold whitespace-nowrap capitalize ${t.direction === 'credit'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                          }`}>
                          {t.direction}
                        </span>
                        : t.status && t.status !== '—'
                          ? <span style={{ backgroundColor: style.bg, color: style.text }}
                            className="inline-flex items-center px-2.5 py-[3px] rounded-full text-[11px] font-semibold whitespace-nowrap capitalize">
                            {t.status}
                          </span>
                          : <span className="text-[#9b9ea4] text-[13px]">—</span>
                      }
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 bg-[#f2f4f6] border-t border-[#c6c6cd] flex flex-col sm:flex-row items-center justify-between flex-shrink-0 gap-3 sm:gap-0">
          <p className="text-[13px] text-[#76777d] text-center sm:text-left">
            {loading ? 'Loading…' : (
              <>Showing <span className="font-semibold text-[#191c1e]">{filtered.length}</span> of <span className="font-semibold text-[#191c1e]">{total}</span> transactions</>
            )}
          </p>
          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] disabled:opacity-40 text-[#76777d] transition-colors">
                <MdOutlineKeyboardArrowLeft size={20} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setCurrentPage(p)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-[13px] font-semibold transition-colors ${p === currentPage ? 'bg-[#2db465] text-white' : 'hover:bg-[#eaf7ef] text-[#1a4d2e]'}`}>
                  {p}
                </button>
              ))}
              <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] disabled:opacity-40 text-[#76777d] transition-colors">
                <MdOutlineKeyboardArrowRight size={20} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Transaction detail drawer */}
      <TransactionDetails
        transaction={activeTransaction}
        isOpen={drawerOpen}
        avatarIndex={activeIdx}
        onClose={closeDrawer}
      />
    </div>
  );
}
