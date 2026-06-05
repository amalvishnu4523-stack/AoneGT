import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { MdOutlineKeyboardArrowRight, MdOutlineKeyboardArrowLeft } from "react-icons/md";
import OrderDetail from '../../components/OrderdetailComponet/Orderdetail';
import {
  getAllOrders,
  getOrdersByStore,
  getOrdersByStatus,
  getOrdersLast7Days,
  getOrdersThisMonth,
  getOrdersByDateRange,
  updateOrderStatus,
} from '../../services/orderService';

// Maps API display_status → badge colors
const STATUS_STYLES = {
  Pending: { bg: '#FFF7ED', text: '#9A3412' },
  Confirmed: { bg: '#EFF6FF', text: '#1E40AF' },
  Packed: { bg: '#F5F3FF', text: '#5B21B6' },
  'Out for Delivery': { bg: '#F0F9FF', text: '#075985' },
  Delivered: { bg: '#F0FDF4', text: '#166534' },
  Returned: { bg: '#F8FAFC', text: '#475569' },
  Refunded: { bg: '#FDF4FF', text: '#86198F' },
  Cancelled: { bg: '#FEF2F2', text: '#991B1B' },
};

// Derive initials from a full name
const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

// Maps user-facing display status → backend internal status query param
const DISPLAY_TO_BACKEND_STATUS = {
  'Pending': 'pending_zoho_sync',
  'Confirmed': 'synced',
  'Packed': 'packed',
  'Out for Delivery': 'out_for_delivery',
  'Delivered': 'delivered',
  'Returned': 'returned',
  'Refunded': 'refunded',
  'Cancelled': 'cancelled',
};

// Format ISO date string → "Jun 03, 2026"
const formatDate = (isoString) => {
  if (!isoString) return '—';
  const d = new Date(isoString);
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
};

// Shape the raw API order into what the table / drawer expect
const mapOrder = (raw) => {
  const displayStatus = raw.display_status || 'Pending';
  const style = STATUS_STYLES[displayStatus] ?? { bg: '#F2F4F6', text: '#45464D' };
  const currency = raw.currency || '$';
  return {
    // ── Identifiers ─────────────────────────────────────────────────────
    id: raw.order_code,                  // display code matches API order_code exactly
    order_code: raw.order_code,                // raw code without #
    order_id: raw.order_id,                  // numeric DB id (used for API calls)
    customer_id: raw.customer_id ?? null,
    // ── Customer ────────────────────────────────────────────────────────
    name: raw.customer_name || 'Unknown Customer',
    email: raw.customer_email || '—',
    initials: getInitials(raw.customer_name),
    avatar: null,
    // ── Store ───────────────────────────────────────────────────────────
    store: raw.store_name || 'Unknown Store',
    store_id: raw.store_id ?? null,   // fixed: raw.store doesn't exist
    // ── Date ────────────────────────────────────────────────────────────
    date: formatDate(raw.created_at),
    timestamp: raw.created_at ? new Date(raw.created_at) : new Date(),
    // ── Financials ──────────────────────────────────────────────────────
    currency,
    total: `${currency} ${parseFloat(raw.total || 0).toFixed(2)}`,
    subtotal: `${currency} ${parseFloat(raw.subtotal || raw.total || 0).toFixed(2)}`,
    tax: `${currency} ${parseFloat(raw.tax || 0).toFixed(2)}`,
    shipping: raw.shipping_fee != null ? `${currency} ${parseFloat(raw.shipping_fee).toFixed(2)}` : 'FREE',
    // ── Status ──────────────────────────────────────────────────────────
    status: displayStatus,                  // uses display_status (human-readable)
    internal_status: raw.status,                    // backend internal status (e.g. 'synced')
    statusBg: style.bg,
    statusText: style.text,
    // ── Payment ─────────────────────────────────────────────────────────
    payment_method: raw.payment_method || '—',
    payment_status: raw.payment_status || '—',
    // ── Items ───────────────────────────────────────────────────────────
    items: [],
    items_count: raw.items_count || 0,
  };
};

export default function OrderManagement() {
  // ── API & Pagination state ──────────────────────────────────────
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ pageSize: 20, total: 0, totalPages: 1 });

  // ── Filter state ───────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('');
  const [storeFilter, setStoreFilter] = useState('All Stores');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateRangeType, setDateRangeType] = useState('All Time');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [selectedOrders, setSelectedOrders] = useState([]);

  // ── Store name → store_id map (ref: readable in callback, no re-render loop) ──
  const storeIdMapRef = useRef({});
  // Separate state just to drive the dropdown re-render when new stores appear
  const [storeOptions, setStoreOptions] = useState([]);
  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // ── Common params shared by all specific API calls ──────────────
      const baseParams = {
        page: currentPage,
        search: searchQuery.trim() || undefined,
      };

      const hasStore = storeFilter !== 'All Stores';
      const hasStatus = statusFilter !== 'All';
      // Translate display label to backend internal status value
      const backendStatus = hasStatus
        ? (DISPLAY_TO_BACKEND_STATUS[statusFilter] ?? statusFilter)
        : undefined;
      const statusParam = hasStatus ? { status: backendStatus } : {};

      let data;

      if (hasStore) {
        // ── Store filter: always use getOrdersByStore, merge all other filters ──
        const storeId = storeIdMapRef.current[storeFilter];
        const extra = { ...baseParams, ...statusParam };
        if (dateRangeType === '7days') extra.period = '7days';
        else if (dateRangeType === 'thisMonth') extra.period = 'this_month';
        else if (dateRangeType === 'custom') {
          if (customStartDate) extra.date_from = customStartDate;
          if (customEndDate) extra.date_to = customEndDate;
        }
        data = storeId != null
          ? await getOrdersByStore(storeId, extra)
          : await getAllOrders({ ...extra, store: storeFilter });

      } else if (dateRangeType === '7days') {
        // ── Last 7 days filter ──────────────────────────────────
        data = await getOrdersLast7Days({ ...baseParams, ...statusParam });

      } else if (dateRangeType === 'thisMonth') {
        // ── This month filter ───────────────────────────────────
        data = await getOrdersThisMonth({ ...baseParams, ...statusParam });

      } else if (dateRangeType === 'custom' && customStartDate) {
        // ── Custom date range filter ────────────────────────────
        data = await getOrdersByDateRange(customStartDate, customEndDate, { ...baseParams, ...statusParam });

      } else if (hasStatus) {
        // ── Status-only filter (no store, no date) ──────────────────
        // Use backendStatus (translated) not the raw display label
        data = await getOrdersByStatus(backendStatus, baseParams);

      } else {
        // ── No filters: fetch all orders ────────────────────────────
        data = await getAllOrders(baseParams);
      }

      const mapped = (data.results ?? []).map(mapOrder);

      // Client-side filter by display_status when a status is selected.
      // Needed because some backend internal statuses (e.g. 'synced') cover
      // multiple display statuses (e.g. 'Confirmed' AND 'Delivered').
      const filtered = hasStatus
        ? mapped.filter((o) => o.status === statusFilter)
        : mapped;

      setOrders(filtered);
      setPagination({
        pageSize: data.page_size ?? 20,
        total: hasStatus ? filtered.length : (data.total ?? mapped.length),
        totalPages: hasStatus ? Math.max(1, Math.ceil(filtered.length / (data.page_size ?? 20))) : (data.total_pages ?? 1),
      });

      // Update the ref (no re-render) then sync dropdown only when new stores appear
      let hasNew = false;
      mapped.forEach((o) => {
        if (o.store && o.store_id != null && !(o.store in storeIdMapRef.current)) {
          storeIdMapRef.current[o.store] = o.store_id;
          hasNew = true;
        }
      });
      if (hasNew) setStoreOptions(Object.keys(storeIdMapRef.current).sort());

    } catch (err) {
      console.error('Failed to load orders:', err);
      setError('Failed to load orders. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchQuery, storeFilter, statusFilter, dateRangeType, customStartDate, customEndDate]);

  // ── Drawer state ────────────────────────────────────────────────
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);

  // Sync effect to watch adjustments and hit the network
  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Reset back to page 1 whenever any filters drop or change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, storeFilter, statusFilter, dateRangeType, customStartDate, customEndDate]);

  // storeOptions is already maintained as state above — no useMemo needed

  // ── Checkbox Interactions ──────────────────────────────────────
  const handleSelectAll = (e) => {
    setSelectedOrders(e.target.checked ? orders.map((o) => o.id) : []);
  };

  const handleSelectOrder = (id) => {
    setSelectedOrders((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // ── Status update: call API + reflect in the table row immediately ─────────
  const handleStatusUpdate = useCallback(async (orderId, newStatus) => {
    try {
      await updateOrderStatus(orderId, { status: newStatus });
      // Update the status badge in the table list without a full refetch
      setOrders((prev) =>
        prev.map((o) => {
          if (o.order_id !== orderId) return o;
          const style = STATUS_STYLES[newStatus] ?? { bg: '#F2F4F6', text: '#45464D' };
          return { ...o, status: newStatus, statusBg: style.bg, statusText: style.text };
        })
      );
      // Also sync the active order shown in the drawer
      setActiveOrder((prev) =>
        prev?.order_id === orderId ? { ...prev, status: newStatus } : prev
      );
    } catch (err) {
      console.error('Failed to update order status from table:', err);
    }
  }, []);

  return (
    <div className="p-2 flex flex-col h-screen font-['Inter'] text-[#191c1e] antialiased relative overflow-hidden">

      {/* Filter Bar */}
      <section className="sticky top-0 z-30 bg-white rounded-xl border border-[#c6c6cd] p-4 mb-4 shadow-sm flex-shrink-0">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">

          {/* Search */}
          <div>
            <label className="text-[12px] font-medium tracking-wider text-[#45464d] mb-1 block">Search</label>
            <input
              className="w-full border border-[#c6c6cd] rounded-lg px-4 py-2 text-[14px] focus:border-[#3980f4] focus:ring-1 focus:ring-[#3980f4] outline-none transition-all"
              placeholder="Code, Name, or Email…"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Store */}
          <div>
            <label className="text-[12px] font-medium tracking-wider text-[#45464d] mb-1 block">Store</label>
            <select
              className="w-full border border-[#c6c6cd] rounded-lg px-2 py-2 text-[14px] bg-white focus:border-[#3980f4] outline-none"
              value={storeFilter}
              onChange={(e) => setStoreFilter(e.target.value)}
            >
              <option value="All Stores">All Stores</option>
              {storeOptions.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div>
            <label className="text-[12px] font-medium tracking-wider text-[#45464d] mb-1 block">Order Status</label>
            <select
              className="w-full border border-[#c6c6cd] rounded-lg px-2 py-2 text-[14px] bg-white focus:border-[#3980f4] outline-none"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Out for Delivery">Out for Delivery</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          {/* Date Range */}
          <div>
            <label className="text-[12px] font-medium tracking-wider text-[#45464d] mb-1 block">Date Range</label>
            <select
              className="w-full border border-[#c6c6cd] rounded-lg px-2 py-2 text-[14px] bg-white focus:border-[#3980f4] outline-none"
              value={dateRangeType}
              onChange={(e) => setDateRangeType(e.target.value)}
            >
              <option value="All Time">All Time</option>
              <option value="7days">Last 7 Days</option>
              <option value="thisMonth">This Month</option>
              <option value="custom">Custom Dates</option>
            </select>
          </div>
        </div>

        {/* Custom date inputs */}
        {dateRangeType === 'custom' && (
          <div className="flex gap-4 mt-4 p-3 bg-[#f2f4f6] rounded-lg">
            <div className="w-1/2">
              <label className="text-[11px] font-semibold text-[#45464d] mb-1 block">Start Date</label>
              <input
                type="date"
                className="w-full border border-[#c6c6cd] rounded-md px-2 py-1 text-[13px]"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
              />
            </div>
            <div className="w-1/2">
              <label className="text-[11px] font-semibold text-[#45464d] mb-1 block">End Date</label>
              <input
                type="date"
                className="w-full border border-[#c6c6cd] rounded-md px-2 py-1 text-[13px]"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
              />
            </div>
          </div>
        )}
      </section>

      {/* Table */}
      <section className="bg-white rounded-xl border border-[#c6c6cd] shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="overflow-y-auto flex-1 min-h-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <table className="w-full text-left border-collapse table-fixed">
            <thead className="sticky top-0 z-20 bg-[#f2f4f6]">
              <tr className="border-b border-[#c6c6cd]">
                <th className="px-6 py-3 text-[12px] font-medium tracking-wider text-[#505f76] uppercase w-16">
                  <input
                    type="checkbox"
                    className="rounded border-[#c6c6cd] text-black focus:ring-black"
                    onChange={handleSelectAll}
                    checked={orders.length > 0 && selectedOrders.length === orders.length}
                  />
                </th>
                <th className="px-6 py-3 text-[12px] font-medium tracking-wider text-[#505f76] uppercase w-28">Order Code</th>
                <th className="px-6 py-3 text-[12px] font-medium tracking-wider text-[#505f76] uppercase">Customer</th>
                <th className="px-6 py-3 text-[12px] font-medium tracking-wider text-[#505f76] uppercase w-32">Store</th>
                <th className="px-6 py-3 text-[12px] font-medium tracking-wider text-[#505f76] uppercase w-36">Date</th>
                <th className="px-6 py-3 text-[12px] font-medium tracking-wider text-[#505f76] uppercase w-28">Total</th>
                <th className="px-6 py-3 text-[12px] font-medium tracking-wider text-[#505f76] uppercase w-36">Status</th>
                <th className="px-6 py-3 text-[12px] font-medium tracking-wider text-[#505f76] uppercase text-right w-32">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#c6c6cd]">
              {loading && (
                <tr>
                  <td colSpan="8" className="text-center py-10 text-[14px] text-[#45464d]">
                    Loading orders…
                  </td>
                </tr>
              )}

              {!loading && error && (
                <tr>
                  <td colSpan="8" className="text-center py-10 text-[14px] text-[#ba1a1a]">
                    {error}
                    <button
                      onClick={fetchOrders}
                      className="ml-3 text-[#3980f4] underline underline-offset-2"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              )}

              {!loading && !error && orders.length === 0 && (
                <tr>
                  <td colSpan="8" className="text-center py-10 text-[14px] text-[#45464d] bg-[#f7f9fb]/50">
                    No orders match the defined filters.
                  </td>
                </tr>
              )}

              {!loading && !error && orders.map((order, idx) => {
                const isChecked = selectedOrders.includes(order.id);
                return (
                  <tr
                    key={order.order_id || idx}
                    className={`hover:bg-[#f2f4f6] transition-colors group ${isChecked ? 'bg-[#d0e1fb]/20' : ''}`}
                  >
                    <td className="px-6 py-2.5">
                      <input
                        type="checkbox"
                        className="rounded border-[#c6c6cd] text-black focus:ring-black"
                        checked={isChecked}
                        onChange={() => handleSelectOrder(order.id)}
                      />
                    </td>
                    <td className="px-6 py-2.5 font-['JetBrains_Mono'] text-[13px] font-semibold truncate">{order.id}</td>
                    <td className="px-6 py-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-[#e6e8ea] flex items-center justify-center text-[11px] font-bold flex-shrink-0">
                          {order.initials}
                        </div>
                        <div className="truncate">
                          <p className="text-[13px] font-semibold text-[#191c1e] leading-tight truncate">{order.name}</p>
                          <p className="text-[11px] text-[#45464d] truncate">{order.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-2.5 text-[13px] truncate">{order.store}</td>
                    <td className="px-6 py-2.5 text-[13px] text-[#45464d] truncate">{order.date}</td>
                    <td className="px-6 py-2.5 text-[13px] font-semibold text-[#191c1e]">{order.total}</td>
                    <td className="px-6 py-2.5">
                      <span
                        className="inline-flex items-center px-2 py-[1px] rounded-full text-[11px] font-bold whitespace-nowrap"
                        style={{ backgroundColor: order.statusBg, color: order.statusText }}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveOrder(order);
                          setIsDrawerOpen(true);
                        }}
                        className="text-[#3980f4] text-[13px] font-semibold hover:underline underline-offset-4"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-3 bg-[#f2f4f6] border-t border-[#c6c6cd] flex items-center justify-between mt-auto flex-shrink-0">
          <p className="text-[14px] text-[#45464d]">
            Showing{' '}
            <span className="font-semibold text-[#191c1e]">
              {orders.length === 0 ? 0 : (currentPage - 1) * pagination.pageSize + 1}–{Math.min(currentPage * pagination.pageSize, pagination.total)}
            </span>{' '}
            of{' '}
            <span className="font-semibold text-[#191c1e]">{pagination.total}</span> orders
          </p>
          <div className="flex items-center gap-1">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] disabled:opacity-40 disabled:hover:bg-transparent transition-colors text-[#76777d]"
            >
              <MdOutlineKeyboardArrowLeft size={20} />
            </button>
            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setCurrentPage(p)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-[14px] font-semibold transition-colors ${p === currentPage ? 'bg-black text-white' : 'hover:bg-[#e6e8ea]'
                  }`}
              >
                {p}
              </button>
            ))}
            <button
              disabled={currentPage === pagination.totalPages}
              onClick={() => setCurrentPage((p) => Math.min(p + 1, pagination.totalPages))}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] disabled:opacity-40 disabled:hover:bg-transparent transition-colors text-[#76777d]"
            >
              <MdOutlineKeyboardArrowRight size={20} />
            </button>
          </div>
        </div>
      </section>

      {/* Order Detail Drawer */}
      <div
        className={`fixed inset-0 z-[60] bg-[#191c1e]/40 backdrop-blur-sm transition-opacity duration-300 ease-in-out ${isDrawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        onClick={() => setIsDrawerOpen(false)}
      >
        <div
          className={`absolute right-0 top-0 h-full w-full bg-white border-l border-[#c6c6cd] shadow-2xl transform transition-transform duration-300 ease-in-out ${isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
            }`}
          onClick={(e) => e.stopPropagation()}
        >
          {activeOrder ? (
            <div className="h-full flex flex-col">
              <OrderDetail
                order={activeOrder}
                onClose={() => setIsDrawerOpen(false)}
                onStatusChange={handleStatusUpdate}
              />
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-[#45464d] text-sm">
              No order selected
            </div>
          )}
        </div>
      </div>
    </div>
  );
}