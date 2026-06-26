import { useState, useEffect, useCallback } from 'react';
import { HiOutlineDownload, HiOutlineRefresh } from 'react-icons/hi';
import { MdOutlineShoppingCartCheckout, MdOutlineAssignmentReturn } from 'react-icons/md';
import {
  getCartAbandonmentReport,
  getRefundsReport,
  exportReportExcel,
  exportReportPdf,
  downloadBlob,
} from '../../services/reportService';

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '—'
    : d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
};

const fmtCurrency = (val, currency = 'AED') => {
  if (val == null || val === '') return '—';
  return `${currency} ${parseFloat(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// ── Shared components ─────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color = '#f97316' }) {
  return (
    <div className="min-w-[140px] sm:min-w-0 flex-shrink-0 bg-white border border-[#e6e8ea] rounded-xl p-4 text-center">
      <p className="text-[11px] text-[#76777d] mb-1 uppercase tracking-wider font-semibold">{label}</p>
      <p className="text-[24px] font-bold text-[#191c1e]" style={{ color }}>{value}</p>
      {sub && <p className="text-[11px] text-[#76777d] mt-0.5">{sub}</p>}
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex justify-center py-12">
      <div className="w-6 h-6 border-2 border-[#2db465] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function ExportButtons({ onExcel, onPdf, loading }) {
  return (
    <div className="flex items-center gap-2">
      <button onClick={onExcel} disabled={loading}
        className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-[#166534] bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 disabled:opacity-50 transition-colors">
        <HiOutlineDownload size={13} /> Excel
      </button>
      <button onClick={onPdf} disabled={loading}
        className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-[#991b1b] bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 transition-colors">
        <HiOutlineDownload size={13} /> PDF
      </button>
    </div>
  );
}

// ── Cart Abandonment Section ──────────────────────────────────────────────────
function CartAbandonmentReport() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true); setError(null);
      const res = await getCartAbandonmentReport();
      setData(res);
    } catch (e) {
      console.error('[CartAbandonment] load failed:', e?.response?.status);
      setError('Failed to load cart abandonment data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleExcel = async () => {
    setExporting(true);
    try {
      const blob = await exportReportExcel({ report: 'cart-abandonment' });
      downloadBlob(blob, 'cart-abandonment-report.xlsx');
    } catch { alert('Export failed. Please try again.'); }
    finally { setExporting(false); }
  };

  const handlePdf = async () => {
    setExporting(true);
    try {
      const blob = await exportReportPdf({ report: 'cart-abandonment' });
      downloadBlob(blob, 'cart-abandonment-report.pdf');
    } catch { alert('Export failed. Please try again.'); }
    finally { setExporting(false); }
  };

  const rows = data?.results ?? data?.carts ?? data?.data ?? [];
  const summary = data?.summary ?? data;

  return (
    <div className="bg-white border border-[#e6e8ea] rounded-2xl overflow-hidden flex flex-col">
      {/* Header */}
      <div className="px-4 sm:px-5 py-4 bg-[#eaf7ef] border-b border-[#e6e8ea] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MdOutlineShoppingCartCheckout size={18} className="text-[#1a4d2e]" />
          <span className="text-[14px] font-bold text-[#191c1e]">Cart Abandonment</span>
          <span className="text-[11px] text-[#76777d] ml-1">Orders started but not completed</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} disabled={loading}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#e6e8ea] text-[#76777d] disabled:opacity-40 transition-colors">
            <HiOutlineRefresh size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <ExportButtons onExcel={handleExcel} onPdf={handlePdf} loading={exporting} />
        </div>
      </div>

      {/* Summary stats */}
      {data && !loading && (
        <div className="flex sm:grid overflow-x-auto sm:overflow-visible grid-cols-2 sm:grid-cols-4 gap-3 p-4 border-b border-[#e6e8ea] [scrollbar-width:none]">
          {/* summary fields: abandoned_carts, total_items, total_value_aed, threshold_hours */}
          <StatCard label="Abandoned Carts" value={summary?.abandoned_carts ?? rows.length} color="#f97316" />
          <StatCard label="Total Items" value={summary?.total_items ?? 0} color="#2db465" />
          <StatCard label="Total Value" value={`AED ${parseFloat(summary?.total_value_aed ?? 0).toLocaleString()}`} color="#991b1b" />
          <StatCard label="Threshold" value={`${summary?.threshold_hours ?? data?.threshold_hours ?? 24}h`} color="#f59e0b" sub="inactivity limit" />
        </div>
      )}

      {/* Table */}
      {loading ? <Spinner /> : error ? (
        <div className="flex flex-col items-center py-10">
          <p className="text-[13px] text-red-500 mb-2">{error}</p>
          <button onClick={load} className="text-[12px] text-[#2db465] underline">Retry</button>
        </div>
      ) : rows.length === 0 ? (
        <p className="text-center py-10 text-[13px] text-[#76777d]">No abandoned cart data available.</p>
      ) : (
        <div className="overflow-x-auto [scrollbar-width:thin] [scrollbar-color:#c6c6cd_transparent]">
          <div className="min-w-[800px]">
            <table className="w-full text-left">
              <thead className="bg-[#eaf7ef]">
              <tr>
                {['Customer', 'Email', 'Items', 'Cart Value', 'Last Activity', 'Store'].map(h => (
                  <th key={h} className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#76777d]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e6e8ea]">
              {rows.map((row, i) => (
                <tr key={row.cart_id ?? i} className="hover:bg-[#f2fbf6] transition-colors group">
                  {/* customer_name from API */}
                  <td className="px-5 py-3 text-[13px] font-semibold text-[#191c1e] group-hover:text-[#2db465] transition-colors">{row.customer_name ?? '—'}</td>
                  {/* customer_email from API */}
                  <td className="px-5 py-3 text-[13px] text-[#76777d] group-hover:text-[#2db465] transition-colors">{row.customer_email ?? '—'}</td>
                  {/* items_count from API */}
                  <td className="px-5 py-3 text-[13px] text-[#45464d]">{row.items_count ?? '—'}</td>
                  {/* subtotal_aed from API */}
                  <td className="px-5 py-3 text-[13px] font-semibold text-[#191c1e]">
                    {row.subtotal_aed ? `AED ${parseFloat(row.subtotal_aed).toLocaleString()}` : '—'}
                  </td>
                  {/* last_updated_at from API */}
                  <td className="px-5 py-3 text-[13px] text-[#76777d]">{fmtDate(row.last_updated_at)}</td>
                  {/* stores[] array from API — join with comma */}
                  <td className="px-5 py-3 text-[13px] text-[#45464d]">
                    {Array.isArray(row.stores) ? row.stores.join(', ') : (row.store_name ?? '—')}
                  </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Refund Analytics Section ──────────────────────────────────────────────────
function RefundAnalyticsReport() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);

  const [status, setStatus] = useState('');
  const [period, setPeriod] = useState('');
  const [storeName, setStoreName] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true); setError(null);
      const res = await getRefundsReport({ status, period, storeName });
      setData(res);
    } catch (e) {
      console.error('[Refunds] load failed:', e?.response?.status);
      setError('Failed to load refund data.');
    } finally {
      setLoading(false);
    }
  }, [status, period, storeName]);

  useEffect(() => { load(); }, [load]);

  const handleExcel = async () => {
    setExporting(true);
    try {
      const blob = await exportReportExcel({ report: 'refunds', status, period, storeName });
      downloadBlob(blob, 'refunds-report.xlsx');
    } catch { alert('Export failed.'); }
    finally { setExporting(false); }
  };

  const handlePdf = async () => {
    setExporting(true);
    try {
      const blob = await exportReportPdf({ report: 'refunds', status, period, storeName });
      downloadBlob(blob, 'refunds-report.pdf');
    } catch { alert('Export failed.'); }
    finally { setExporting(false); }
  };

  // ── Map confirmed API response fields ──────────────────────────────────────
  // { page, page_size, total, total_pages, summary, results[], date_filter }
  const rows = data?.results ?? [];
  const summary = data?.summary ?? {};
  const total = data?.total ?? 0;

  // summary fields: total_returns, total_refund_amount_aed,
  //                 completed_count, completed_refund_amount_aed,
  //                 by_status {}, by_reason {}
  const byStatus = summary?.by_status ? Object.entries(summary.by_status) : [];
  const byReason = summary?.by_reason ? Object.entries(summary.by_reason) : [];

  return (
    <div className="bg-white border border-[#e6e8ea] rounded-2xl overflow-hidden flex flex-col">
      {/* Header */}
      <div className="px-4 sm:px-5 py-4 bg-[#eaf7ef] border-b border-[#e6e8ea] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MdOutlineAssignmentReturn size={18} className="text-[#1a4d2e]" />
          <span className="text-[14px] font-bold text-[#191c1e]">Refund Analytics</span>
          <span className="text-[11px] text-[#76777d] ml-1">Refund rates, reasons and amounts</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} disabled={loading}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#e6e8ea] text-[#76777d] disabled:opacity-40 transition-colors">
            <HiOutlineRefresh size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <ExportButtons onExcel={handleExcel} onPdf={handlePdf} loading={exporting} />
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 sm:px-5 py-3 border-b border-[#e6e8ea] grid grid-cols-2 sm:flex sm:flex-wrap gap-3 items-end">
        <div className="w-full sm:w-auto">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">Status</label>
          <select value={status} onChange={e => setStatus(e.target.value)}
            className="w-full sm:w-auto border border-[#c6c6cd] rounded-lg px-3 py-1.5 text-[12px] bg-white outline-none focus:border-[#2db465] sm:min-w-[130px]">
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
        <div className="w-full sm:w-auto">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">Period</label>
          <select value={period} onChange={e => setPeriod(e.target.value)}
            className="w-full sm:w-auto border border-[#c6c6cd] rounded-lg px-3 py-1.5 text-[12px] bg-white outline-none focus:border-[#2db465] sm:min-w-[130px]">
            <option value="">All Time</option>
            <option value="today">Today</option>
            <option value="this_week">This Week</option>
            <option value="this_month">This Month</option>
            <option value="last_month">Last Month</option>
          </select>
        </div>
        <div className="w-full sm:w-auto col-span-2">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">Store</label>
          <input
            type="text"
            value={storeName}
            onChange={e => setStoreName(e.target.value)}
            placeholder="e.g. Own Store"
            className="w-full sm:w-auto border border-[#c6c6cd] rounded-lg px-3 py-1.5 text-[12px] outline-none focus:border-[#2db465] sm:w-[140px]"
          />
        </div>
        {(status || period || storeName) && (
          <button onClick={() => { setStatus(''); setPeriod(''); setStoreName(''); }}
            className="w-full sm:w-auto col-span-2 px-3 py-1.5 text-[12px] font-semibold text-[#76777d] border border-[#c6c6cd] rounded-lg hover:bg-[#f2f4f6] sm:self-end">
            Clear
          </button>
        )}
      </div>

      {/* Summary stats — using exact API field names */}
      {data && !loading && (
        <div className="p-4 border-b border-[#e6e8ea] space-y-4">
          <div className="flex sm:grid overflow-x-auto sm:overflow-visible grid-cols-2 sm:grid-cols-4 gap-3 [scrollbar-width:none]">
            <StatCard label="Total Returns" value={summary.total_returns ?? 0} />
            <StatCard label="Total Refund Amt" value={`AED ${parseFloat(summary.total_refund_amount_aed ?? 0).toLocaleString()}`} color="#991b1b" />
            <StatCard label="Completed" value={summary.completed_count ?? 0} color="#166534" />
            <StatCard label="Completed Amt" value={`AED ${parseFloat(summary.completed_refund_amount_aed ?? 0).toLocaleString()}`} color="#f97316" />
          </div>
        </div>
      )}

      {/* Table / States */}
      {loading ? <Spinner /> : error ? (
        <div className="flex flex-col items-center py-10">
          <p className="text-[13px] text-red-500 mb-2">{error}</p>
          <button onClick={load} className="text-[12px] text-[#2db465] underline">Retry</button>
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-[#76777d]">
          <MdOutlineAssignmentReturn size={32} className="mb-2 text-[#c6c6cd]" />
          <p className="text-[14px] font-medium">No refund records found.</p>
          <p className="text-[12px] mt-1 text-[#9b9ea4]">
            {total === 0 ? 'There are no refunds matching the selected filters.' : `0 of ${total} results shown.`}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto [scrollbar-width:thin] [scrollbar-color:#c6c6cd_transparent]">
          <div className="min-w-[800px]">
            <table className="w-full text-left">
              <thead className="bg-[#eaf7ef]">
                <tr>
                  {['Return ID', 'Order', 'Customer', 'Reason', 'Refund Amount', 'Status', 'Date'].map(h => (
                    <th key={h} className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#76777d]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6e8ea]">
                {rows.map((row, i) => {
                  const sc = {
                    completed: { bg: '#f0fdf4', text: '#166634' },
                    pending: { bg: '#fff7ed', text: '#9a3412' },
                    rejected: { bg: '#fef2f2', text: '#991b1b' },
                  }[row.status?.toLowerCase()] ?? { bg: '#f2f4f6', text: '#45464d' };
                  return (
                    <tr key={row.return_id ?? row.id ?? i} className="hover:bg-[#f2fbf6] transition-colors group">
                      <td className="px-5 py-3 text-[12px] font-mono font-semibold text-[#2db465]">#{row.return_id ?? row.id}</td>
                      <td className="px-5 py-3 text-[12px] font-mono text-[#45464d]">{row.order_code ?? row.order_id ?? '—'}</td>
                      <td className="px-5 py-3 text-[13px] text-[#191c1e]">
                        <p className="font-semibold group-hover:text-[#2db465] transition-colors">{row.customer_name ?? '—'}</p>
                        <p className="text-[11px] text-[#76777d] group-hover:text-[#2db465] transition-colors">{row.customer_email ?? ''}</p>
                      </td>
                      <td className="px-5 py-3 text-[13px] text-[#45464d]">{row.return_reason_label ?? row.return_reason ?? '—'}</td>
                      <td className="px-5 py-3 text-[13px] font-semibold text-[#191c1e]">
                        {row.refund_amount ? `AED ${parseFloat(row.refund_amount).toLocaleString()}` : '—'}
                      </td>
                      <td className="px-5 py-3">
                        <span style={{ backgroundColor: sc.bg, color: sc.text }}
                          className="text-[11px] font-semibold px-2.5 py-[3px] rounded-full whitespace-nowrap capitalize">
                          {row.status_label ?? row.status ?? '—'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[13px] text-[#76777d]">{fmtDate(row.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ReportManagement() {
  return (
    <div className="p-4 sm:p-6 h-full overflow-y-auto font-['Inter'] bg-[#f2f4f6] text-[#191c1e] antialiased space-y-4 sm:space-y-6">



      {/* Cart Abandonment */}
      <CartAbandonmentReport />

      {/* Refund Analytics */}
      <RefundAnalyticsReport />

    </div>
  );
}
