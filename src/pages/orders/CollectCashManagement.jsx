import { useState, useEffect, useCallback } from 'react';
import { MdOutlineKeyboardArrowRight, MdOutlineKeyboardArrowLeft } from 'react-icons/md';
import { HiOutlineSearch } from 'react-icons/hi';
import OrderDetail from '../../components/OrderdetailComponet/Orderdetail';
import useDashboardSocket from '../../services/socketService/useDashboardSocket';
import { getPayOnDeliveryOrders, collectCodPayment, updateOrderStatus } from '../../services/orderService';
import { Layers, Banknote, CreditCard } from 'lucide-react';
import { showToast } from '../../utils/toast';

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

export default function CollectCashManagement() {
  const [orders, setOrders] = useState([]);
  const [unfilteredOrders, setUnfilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ pageSize: 20, total: 0, totalPages: 1 });
  const [verifyingId, setVerifyingId] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState(''); // '' (All), 'cash_on_delivery', 'card_on_delivery'

  // Drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);

  // ── Debounce search input ─────────────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 400);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let processedSearch = debouncedSearch.trim();
      const isShortOrderCode = /^\d[a-zA-Z0-9]{1,4}$/.test(processedSearch);
      if (isShortOrderCode) {
        processedSearch = processedSearch.padStart(6, '0').toUpperCase();
      } else if (processedSearch.toLowerCase().startsWith('0')) {
        processedSearch = processedSearch.toUpperCase();
      }

      const data = await getPayOnDeliveryOrders({
        paymentMethod: paymentMethodFilter,
        search: processedSearch,
        page: currentPage,
        pageSize: 20,
      });

      const results = data?.results ?? (Array.isArray(data) ? data : []);
      const total = data?.total ?? results.length;
      const totalPages = data?.total_pages ?? Math.max(1, Math.ceil(total / 20));

      const mappedResults = results.map(mapOrder);
      setOrders(mappedResults);
      if (!processedSearch) {
        setUnfilteredOrders(mappedResults);
      }
      setPagination({
        pageSize: 20,
        total,
        totalPages,
      });

    } catch (err) {
      console.error('[CollectCashManagement] fetch failed:', err?.response?.status, err?.message);
      setError('Failed to load orders. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, paymentMethodFilter, debouncedSearch]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  // Reset page when filters change
  useEffect(() => { setCurrentPage(1); }, [paymentMethodFilter, debouncedSearch]);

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
      console.error('[CollectCashManagement] status update failed:', err);
    }
  }, []);

  // ── Verify Payment Action ─────────────────────────────────────────────────
  const handleVerifyPayment = async (order) => {
    if (verifyingId != null) return;
    setVerifyingId(order.order_id);
    try {
      await collectCodPayment(order.order_id);
      showToast.success(`Payment verified successfully for order ${order.id}.`);
      fetchOrders();
    } catch (err) {
      console.error('[CollectCashManagement] payment verification failed:', err);
      const msg = err?.response?.data?.message ?? err?.response?.data?.detail ?? 'Failed to verify payment.';
      showToast.error(msg);
    } finally {
      setVerifyingId(null);
    }
  };

  const sourceOrders = orders.length > 0 ? orders : unfilteredOrders;
  const displayedOrders = searchQuery.trim()
    ? sourceOrders.filter(o => {
        const q = searchQuery.toLowerCase().trim();
        return (
          o.order_code.toLowerCase().includes(q) ||
          o.name.toLowerCase().includes(q) ||
          o.email.toLowerCase().includes(q)
        );
      })
    : orders;

  const isSearching = searchQuery.trim().length > 0;
  const currentTotal = isSearching ? displayedOrders.length : pagination.total;
  const showFrom = isSearching
    ? (displayedOrders.length === 0 ? 0 : 1)
    : (orders.length === 0 ? 0 : (currentPage - 1) * pagination.pageSize + 1);
  const showTo = isSearching
    ? displayedOrders.length
    : Math.min(currentPage * pagination.pageSize, pagination.total);
  const showPaginationButtons = isSearching
    ? false
    : pagination.totalPages > 1;

  return (
    <div className="p-4 sm:p-6 flex flex-col h-full font-['Inter'] text-[#191c1e] antialiased overflow-hidden">

      {/* ── Filter bar ───────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-[#c6c6cd] shadow-sm p-4 mb-4 flex-shrink-0">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">

          {/* Search */}
          <div className="w-full sm:w-80">
            <div className="relative">
              <HiOutlineSearch size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#76777d] pointer-events-none" />
              <input
                type="text"
                placeholder="Search by order number or customer name…"
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                className="w-full pl-9 pr-3 py-2 border border-[#c6c6cd] rounded-lg text-[13px] outline-none focus:border-[#2db465] focus:ring-1 focus:ring-[#2db465] transition-all"
              />
            </div>
          </div>

          {/* Payment Method Filters (Tabs) */}
          <div className="flex bg-[#f8fafc] p-1 rounded-xl w-full sm:w-auto border border-slate-200 shadow-sm gap-0.5 sm:gap-1">
            <button
              onClick={() => setPaymentMethodFilter('')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-0.5 sm:gap-1.5 px-2 py-1 sm:px-4 sm:py-1.5 text-[10px] sm:text-[13px] font-semibold rounded-lg transition-all duration-200 ${paymentMethodFilter === ''
                  ? 'bg-[#eaf7ef] text-[#1a4d2e] border border-[#2db465]/35 shadow-sm'
                  : 'text-[#1a4d2e]/70 hover:text-[#1a4d2e] hover:bg-[#eaf7ef]/30 border border-transparent'
                }`}
            >
              <Layers className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 ${paymentMethodFilter === '' ? 'text-emerald-700' : 'text-emerald-600/50'}`} />
              All
            </button>
            <button
              onClick={() => setPaymentMethodFilter('cash_on_delivery')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-0.5 sm:gap-1.5 px-2 py-1 sm:px-4 sm:py-1.5 text-[10px] sm:text-[13px] font-semibold rounded-lg transition-all duration-200 ${paymentMethodFilter === 'cash_on_delivery'
                  ? 'bg-[#eaf7ef] text-[#1a4d2e] border border-[#2db465]/35 shadow-sm'
                  : 'text-[#1a4d2e]/70 hover:text-[#1a4d2e] hover:bg-[#eaf7ef]/30 border border-transparent'
                }`}
            >
              <Banknote className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 ${paymentMethodFilter === 'cash_on_delivery' ? 'text-emerald-700' : 'text-emerald-600/50'}`} />
              Cash on Delivery
            </button>
            <button
              onClick={() => setPaymentMethodFilter('card_on_delivery')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-0.5 sm:gap-1.5 px-2 py-1 sm:px-4 sm:py-1.5 text-[10px] sm:text-[13px] font-semibold rounded-lg transition-all duration-200 ${paymentMethodFilter === 'card_on_delivery'
                  ? 'bg-[#eaf7ef] text-[#1a4d2e] border border-[#2db465]/35 shadow-sm'
                  : 'text-[#1a4d2e]/70 hover:text-[#1a4d2e] hover:bg-[#eaf7ef]/30 border border-transparent'
                }`}
            >
              <CreditCard className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 ${paymentMethodFilter === 'card_on_delivery' ? 'text-emerald-700' : 'text-emerald-600/50'}`} />
              Card on Delivery
            </button>
          </div>

        </div>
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
                <th className="px-6 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#76777d] text-right w-36 pr-6">Action</th>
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
              {!loading && !error && displayedOrders.length === 0 && (
                <tr><td colSpan="7" className="text-center py-14 text-[14px] text-[#76777d]">
                  No orders match the current filters.
                </td></tr>
              )}

              {/* Data rows */}
              {!loading && !error && displayedOrders.map((order, idx) => {
                const avatarColor = AVATAR_COLORS[idx % AVATAR_COLORS.length];
                const isVerifying = verifyingId === order.order_id;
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

                    {/* Action */}
                    <td className="px-6 py-3 w-36 text-right pr-6" onClick={e => e.stopPropagation()}>
                      {order.status === 'Delivered' ? (
                        <span className="inline-flex items-center px-2.5 py-[3px] rounded-full text-[11px] font-semibold bg-red-50 text-red-600 border border-red-100 whitespace-nowrap">
                          Already Paid
                        </span>
                      ) : order.status === 'Returned' ? (
                        <span className="inline-flex items-center px-2.5 py-[3px] rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
                          Returned
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isVerifying}
                          onClick={() => handleVerifyPayment(order)}
                          className="text-[#2db465] text-[13px] font-semibold hover:underline underline-offset-4 disabled:opacity-40 disabled:no-underline"
                        >
                          {isVerifying ? 'Verifying…' : 'Verify Payment'}
                        </button>
                      )}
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
                  {showFrom}–{showTo}
                </span>{' '}
                of <span className="font-semibold text-[#191c1e]">{currentTotal}</span> orders
              </>
            )}
          </p>
          {showPaginationButtons && (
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
