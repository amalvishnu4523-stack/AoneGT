import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { MdOutlineKeyboardArrowRight, MdOutlineKeyboardArrowLeft } from "react-icons/md";
import OrderDetail from '../../components/OrderdetailComponet/Orderdetail';
import { getAllOrders } from '../../services/orderService'; // Path to your api module

// Maps API display_status → badge colors
const STATUS_STYLES = {
  Pending:            { bg: '#FFF7ED', text: '#9A3412' },
  Confirmed:          { bg: '#EFF6FF', text: '#1E40AF' },
  'Out for Delivery': { bg: '#F0F9FF', text: '#075985' },
  Delivered:          { bg: '#F0FDF4', text: '#166534' },
  Cancelled:          { bg: '#FEF2F2', text: '#991B1B' },
};

// Derive initials from a full name
const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

// Format ISO date string → "Jun 03, 2026"
const formatDate = (isoString) => {
  if (!isoString) return '—';
  const d = new Date(isoString);
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
};

// Shape the raw API order into what the table / drawer expect
const mapOrder = (raw) => {
  const style = STATUS_STYLES[raw.display_status] ?? { bg: '#F2F4F6', text: '#45464D' };
  return {
    id: `#${raw.order_code}`,
    order_id: raw.order_id,
    name: raw.customer_name || 'Unknown Customer',
    email: raw.customer_email || '—',
    initials: getInitials(raw.customer_name),
    avatar: null,
    store: raw.store_name || 'Unknown Store',
    date: formatDate(raw.created_at),
    timestamp: raw.created_at ? new Date(raw.created_at) : new Date(),
    total: `${raw.currency || '$'} ${parseFloat(raw.total || 0).toFixed(2)}`,
    subtotal: `${raw.currency || '$'} ${parseFloat(raw.total || 0).toFixed(2)}`,
    tax: `${raw.currency || '$'} 0.00`,
    shipping: 'FREE',
    status: raw.display_status || 'Pending',
    statusBg: style.bg,
    statusText: style.text,
    payment_method: raw.payment_method,
    payment_status: raw.payment_status,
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

  // ── Drawer state ───────────────────────────────────────────────
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);

  // ── Fetch orders from API (Server-Driven) ───────────────────────
  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Build parameters dynamic to backend expectations
      const params = {
        page: currentPage,
        search: searchQuery.trim() || undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        store: storeFilter !== 'All Stores' ? storeFilter : undefined,
      };

      // Map date selection fields to API query structure
      if (dateRangeType === '7days') {
        params.period = '7days';
      } else if (dateRangeType === 'thisMonth') {
        params.period = 'this_month';
      } else if (dateRangeType === 'custom') {
        if (customStartDate) params.date_from = customStartDate;
        if (customEndDate) params.date_to = customEndDate;
      }

      const data = await getAllOrders(params);
      const mapped = (data.results ?? []).map(mapOrder);
      
      setOrders(mapped);
      setPagination({
        pageSize: data.page_size ?? 20,
        total: data.total ?? mapped.length,
        totalPages: data.total_pages ?? 1,
      });
    } catch (err) {
      console.error('Failed to load orders:', err);
      setError('Failed to load orders. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchQuery, storeFilter, statusFilter, dateRangeType, customStartDate, customEndDate]);

  // Sync effect to watch adjustments and hit the network
  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Reset back to page 1 whenever any filters drop or change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, storeFilter, statusFilter, dateRangeType, customStartDate, customEndDate]);

  // Unique list of options derived from local states
  const storeOptions = useMemo(() => {
    const names = [...new Set(orders.map((o) => o.store))].sort();
    return names;
  }, [orders]);

  // ── Checkbox Interactions ──────────────────────────────────────
  const handleSelectAll = (e) => {
    setSelectedOrders(e.target.checked ? orders.map((o) => o.id) : []);
  };

  const handleSelectOrder = (id) => {
    setSelectedOrders((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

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
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-[14px] font-semibold transition-colors ${
                  p === currentPage ? 'bg-black text-white' : 'hover:bg-[#e6e8ea]'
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
        className={`fixed inset-0 z-[60] bg-[#191c1e]/40 backdrop-blur-sm transition-opacity duration-300 ease-in-out ${
          isDrawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsDrawerOpen(false)}
      >
        <div
          className={`absolute right-0 top-0 h-full w-full bg-white border-l border-[#c6c6cd] shadow-2xl transform transition-transform duration-300 ease-in-out ${
            isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {activeOrder ? (
            <div className="h-full flex flex-col">
              <OrderDetail order={activeOrder} onClose={() => setIsDrawerOpen(false)} />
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