import { useState, useEffect } from 'react';
import { IoClose } from 'react-icons/io5';
import { MdOutlineCheckCircle, MdOutlineLocalShipping, MdOutlineInventory2, MdOutlinePayment } from 'react-icons/md';
import { BsBoxSeam, BsClock, BsGeoAlt, BsPerson } from 'react-icons/bs';
import {
  getOrderDetails,
  getOrderTimeline,
  updateOrderStatus,
  verifyPayment,
} from '../../services/orderService';
import { getUserRole } from '../../utils/getUserRole';
import { getDisplayName } from '../../utils/getDisplayName';

// ── Status config ─────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  Pending: { label: 'Pending', bg: '#FFF7ED', text: '#9A3412', dot: 'bg-amber-400' },
  Packed: { label: 'Packed', bg: '#F5F3FF', text: '#5B21B6', dot: 'bg-purple-400' },
  'Out for Delivery': { label: 'Out for Delivery', bg: '#F0F9FF', text: '#075985', dot: 'bg-teal-400' },
  Delivered: { label: 'Delivered', bg: '#F0FDF4', text: '#166534', dot: 'bg-emerald-400' },
  Cancelled: { label: 'Cancelled', bg: '#FEF2F2', text: '#991B1B', dot: 'bg-red-400' },
};

// Workflow steps shown in timeline
const WORKFLOW = ['Pending', 'Packed', 'Out for Delivery', 'Delivered'];

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '—'
    : d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
};

const fmtDateTime = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  const date = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${date} · ${time}`;
};

const formatUserDisplayName = (user) => {
  if (!user) return null;

  if (user.name && !user.first_name && !user.last_name && !user.email && !user.role) {
    return user.name;
  }

  const name = getDisplayName(user);
  const role = getUserRole(user);

  if (!name || name === 'User') {
    return role;
  }
  if (name.toLowerCase() === role.toLowerCase()) {
    return role;
  }
  return `${name} (${role})`;
};

const getUpdaterRoleOrName = (entry) => {
  if (entry.changed_by) {
    return formatUserDisplayName(entry.changed_by);
  }
  if (entry.actor) {
    return entry.actor;
  }
  return 'System';
};

const getEventActorDisplay = (event) => {
  const actorObj = event.changed_by ?? event.performed_by ?? event.user ?? null;
  if (actorObj && typeof actorObj === 'object') {
    return formatUserDisplayName(actorObj);
  }
  const actorStr = event.actor ?? event.admin_name ?? (typeof actorObj === 'string' ? actorObj : null);
  if (actorStr) return actorStr;
  return null;
};

// ── Tiny shared components ────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, bg: '#F2F4F6', text: '#45464D', dot: 'bg-slate-400' };
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold"
      style={{ backgroundColor: cfg.bg, color: cfg.text }}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function SectionCard({ icon: Icon, title, children, action }) {
  return (
    <div className="bg-white rounded-xl border border-[#e6e8ea] overflow-hidden">
      <div className="px-5 py-3 bg-[#f7f9fb] border-b border-[#e6e8ea] flex items-center justify-between">
        <div className="flex items-center gap-2">
          {Icon && <Icon size={15} className="text-[#45464d]" />}
          <span className="text-[13px] font-semibold text-[#191c1e]">{title}</span>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function Spinner() {
  return <div className="flex justify-center py-8"><div className="w-5 h-5 border-2 border-[#166534] border-t-transparent rounded-full animate-spin" /></div>;
}

// ── Update Status Modal ───────────────────────────────────────────────────────
function UpdateStatusModal({ currentStatus, orderId, onClose, onUpdated }) {
  const [selected, setSelected] = useState(currentStatus);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  const handleSave = async () => {
    if (selected === 'Cancelled' && !reason.trim()) return;
    setLoading(true);
    setErr(null);
    try {
      const payload = { status: selected };
      if (selected === 'Cancelled' && reason.trim()) payload.reason = reason.trim();
      await updateOrderStatus(orderId, payload);
      onUpdated(selected);
      onClose();
    } catch (e) {
      setErr(e?.response?.data?.detail ?? e?.response?.data?.message ?? 'Failed to update status.');
    } finally {
      setLoading(false);
    }
  };

  const cfg = STATUS_CONFIG[selected] ?? {};

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden" style={{ fontFamily: 'Inter, sans-serif' }}>
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-[#191c1e]">Update Order Status</h3>
            <p className="text-[11px] text-[#76777d] mt-0.5 font-mono">Order #{orderId}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-400">
            <IoClose size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {err && <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-[12px] text-red-700">{err}</div>}

          {/* Dropdown */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-2 block">Target Status</label>
            <div className="relative">
              <select
                value={selected}
                onChange={e => setSelected(e.target.value)}
                className="w-full appearance-none rounded-xl text-[14px] py-2.5 px-3 pr-8 outline-none focus:ring-2 bg-slate-50 border"
                style={{ borderColor: cfg.text ?? '#c6c6cd', boxShadow: `0 0 0 1px ${cfg.bg ?? '#f2f4f6'}` }}
              >
                {WORKFLOW.map(s => <option key={s} value={s}>{s}</option>)}
                <option value="Cancelled">Cancelled</option>
              </select>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none text-xs">▼</span>
            </div>
          </div>

          {/* Quick select pills */}
          <div className="flex flex-wrap gap-2">
            {[...WORKFLOW, 'Cancelled'].map(s => {
              const c = STATUS_CONFIG[s] ?? {};
              return (
                <button key={s} type="button" onClick={() => setSelected(s)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${selected === s ? 'ring-2 ring-offset-1 ring-current scale-105' : 'opacity-60 hover:opacity-100'}`}
                  style={{ backgroundColor: c.bg, color: c.text }}>
                  {s}
                </button>
              );
            })}
          </div>

          {/* Cancellation reason */}
          {selected === 'Cancelled' && (
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-red-500 mb-2 block">
                Reason for Cancellation *
              </label>
              <textarea rows={3} value={reason} onChange={e => setReason(e.target.value)}
                placeholder="Explain why this order is being cancelled…"
                className="w-full bg-red-50 border border-red-200 rounded-xl text-[13px] px-3 py-2.5 outline-none focus:ring-2 focus:ring-red-300 resize-none" />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-2">
          <button onClick={onClose}
            className="px-4 py-2 border border-slate-200 text-slate-700 text-[13px] font-semibold rounded-xl hover:bg-slate-50">
            Cancel
          </button>
          <button onClick={handleSave} disabled={loading || (selected === 'Cancelled' && !reason.trim())}
            className="px-5 py-2 bg-[#166534] text-white text-[13px] font-bold rounded-xl hover:bg-green-800 disabled:opacity-50 transition-colors">
            {loading ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Verify Payment Modal (for digital payments) ───────────────────────────────────
function VerifyPaymentModal({ order, onClose, onVerified }) {
  const [amount, setAmount] = useState(order?.total != null ? parseFloat(order.total).toFixed(2) : "");
  const [gatewayRef, setGatewayRef] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  const handleSave = async () => {
    if (!amount.trim()) {
      setErr("Amount is required");
      return;
    }
    if (!gatewayRef.trim()) {
      setErr("Gateway reference is required");
      return;
    }
    setLoading(true);
    setErr(null);
    try {
      await verifyPayment(order.order_id, {
        amount: amount.trim(),
        gateway_reference: gatewayRef.trim(),
      });
      onVerified();
      onClose();
    } catch (e) {
      const errorData = e?.response?.data;
      setErr(
        errorData
          ? (typeof errorData === 'object' ? errorData.message || errorData.detail || JSON.stringify(errorData) : String(errorData))
          : 'Failed to verify payment.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden" style={{ fontFamily: 'Inter, sans-serif' }}>
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-[#191c1e]">Verify Payment</h3>
            <p className="text-[11px] text-[#76777d] mt-0.5 font-mono">Order #{order.order_id}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-400">
            <IoClose size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {err && <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-[12px] text-red-700">{err}</div>}

          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1.5 block">Amount ({order?.currency || 'AED'})</label>
            <input
              type="text"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 731.85"
              className="w-full rounded-xl text-[14px] py-2.5 px-3 outline-none bg-slate-50 border border-[#c6c6cd] focus:border-green-700 transition-all font-mono"
              required
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1.5 block">Gateway Reference</label>
            <input
              type="text"
              value={gatewayRef}
              onChange={(e) => setGatewayRef(e.target.value)}
              placeholder="e.g. TXN-TEST-001"
              className="w-full rounded-xl text-[14px] py-2.5 px-3 outline-none bg-slate-50 border border-[#c6c6cd] focus:border-green-700 transition-all font-mono"
              required
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-2">
          <button onClick={onClose}
            className="px-4 py-2 border border-slate-200 text-slate-700 text-[13px] font-semibold rounded-xl hover:bg-slate-50">
            Cancel
          </button>
          <button onClick={handleSave} disabled={loading}
            className="px-5 py-2 bg-[#166534] text-white text-[13px] font-bold rounded-xl hover:bg-green-800 disabled:opacity-50 transition-colors">
            {loading ? 'Verifying…' : 'Verify'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function OrderDetail({ order, onClose, onStatusChange }) {
  const [orderStatus, setOrderStatus] = useState(order?.status || 'Pending');
  const [showModal, setShowModal] = useState(false);
  const [statusLog, setStatusLog] = useState([]); // local history of status changes
  const [apiStatusHistory, setApiStatusHistory] = useState([]);

  // Detail data
  const [details, setDetails] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Timeline
  const [timeline, setTimeline] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  // Payment
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [paymentVerified, setPaymentVerified] = useState(
    order?.payment_status === 'Verified' || order?.payment_status === 'paid'
  );

  const paymentMethod = details?.payment_method ?? order?.payment_method ?? '—';
  const isCOD = String(paymentMethod).toLowerCase() === 'cod' ||
    String(paymentMethod).toLowerCase().includes('cash') ||
    String(paymentMethod).toLowerCase().includes('delivery');

  // Sync when order prop changes
  useEffect(() => {
    if (order?.status) setOrderStatus(order.status);
    setPaymentVerified(order?.payment_status === 'Verified' || order?.payment_status === 'paid');
  }, [order?.order_id, order?.status]);

  // Fetch detail
  useEffect(() => {
    if (!order?.order_id) return;
    setDetailLoading(true);
    getOrderDetails(order.order_id)
      .then(data => setDetails(data))
      .catch(e => console.error('Order detail error:', e?.response?.status))
      .finally(() => setDetailLoading(false));
  }, [order?.order_id]);

  // Fetch timeline
  useEffect(() => {
    if (!order?.order_id) return;
    setTimelineLoading(true);
    getOrderTimeline(order.order_id)
      .then(data => {
        const events = Array.isArray(data) ? data : (data?.results ?? data?.timeline ?? []);
        setTimeline(events);
        if (data?.status_history) {
          setApiStatusHistory(data.status_history);
        }
      })
      .catch(e => console.error('Timeline error:', e?.response?.status))
      .finally(() => setTimelineLoading(false));
  }, [order?.order_id]);

  // Payment verify / Cash collection
  const handleVerify = async () => {
    if (!order?.order_id) return;

    if (isCOD) {
      // Cash on delivery orders use the collect-cash endpoint (no modal needed)
      setVerifyLoading(true);
      try {
        await collectCash(order.order_id);
        setPaymentVerified(true);
      } catch (e) {
        const errorData = e?.response?.data;
        console.error('Payment verification error:', errorData);
        const errorMsg = errorData
          ? (typeof errorData === 'object' ? errorData.message || errorData.detail || JSON.stringify(errorData) : String(errorData))
          : (e.message || 'Payment verification failed.');
        alert(`Payment verification failed: ${errorMsg}`);
      } finally {
        setVerifyLoading(false);
      }
    } else {
      // Digital payment orders open the VerifyPaymentModal to collect amount and gateway_reference
      setShowVerifyModal(true);
    }
  };

  // Status updated
  const handleStatusUpdated = (newStatus) => {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const role = getUserRole(user);
    const entry = {
      from: orderStatus,
      to: newStatus,
      timestamp: fmtDateTime(new Date().toISOString()),
      actor: role,
      changed_at: new Date().toISOString(),
      changed_by: user || { name: role },
      message: `Status manually updated to ${newStatus}.`,
    };
    setStatusLog(prev => [entry, ...prev]);
    setApiStatusHistory(prev => [entry, ...prev]);
    setOrderStatus(newStatus);
    onStatusChange?.(order.order_id, newStatus);
  };

  if (!order) return null;

  const items = details?.items ?? order?.items ?? [];
  const shippingAddr = details?.delivery_address ?? details?.shipping_address ?? details?.address ?? null;
  const paymentStatus = details?.payment_status ?? order?.payment_status ?? '—';

  const apiSteps = details?.tracking_status?.tracking?.steps ?? [];
  const finalTimeline = timeline.length > 0 ? timeline : apiSteps;
  const hasApiTimeline = finalTimeline.length > 0;

  const currentStepIdx = WORKFLOW.indexOf(orderStatus);

  return (
    <div className="h-full bg-[#f7f9fb] flex flex-col font-['Inter'] overflow-hidden">

      {/* ── Header ──────────────────────────────────────────────── */}
      <div className="bg-white border-b border-[#e6e8ea] px-6 py-4 flex-shrink-0">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-[18px] font-bold text-[#191c1e]">Order {order.id}</h2>
              <StatusBadge status={orderStatus} />
            </div>
            <p className="text-[13px] text-[#76777d] mt-1">
              Placed on {order.date} · {order.store}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
            {/* Update Status */}
            {orderStatus !== 'Delivered' && orderStatus !== 'Cancelled' && (
              <button onClick={() => setShowModal(true)}
                className="flex items-center gap-2 px-4 py-2 border border-green-700 bg-white text-green-800 text-[13px] font-bold rounded-xl hover:-translate-y-0.5 hover:shadow-md hover:bg-green-50 transition-all duration-300 shadow-sm">
                <MdOutlineCheckCircle size={16} />
                Update Status
              </button>
            )}
            {/* Close */}
            <button onClick={onClose}
              className="w-9 h-9 flex items-center justify-center rounded-xl bg-red-500 hover:bg-red-600 text-white border border-transparent hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
              <IoClose size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Body ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5">

        {/* ── Status workflow progress ───────────────────────────── */}
        {orderStatus !== 'Cancelled' && (
          <div className="bg-white rounded-xl border border-[#e6e8ea] px-6 py-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-4">Order Progress</p>
            <div className="flex items-center gap-0">
              {WORKFLOW.map((step, i) => {
                const done = i <= currentStepIdx;
                const current = i === currentStepIdx;
                const cfg = STATUS_CONFIG[step];
                return (
                  <div key={step} className="flex items-center flex-1 last:flex-none">
                    <div className="flex flex-col items-center gap-1.5">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold border-2 transition-all ${done
                        ? 'bg-[#166534] border-[#166534] text-white'
                        : 'bg-white border-[#e6e8ea] text-[#c6c6cd]'
                        } ${current ? 'ring-4 ring-[#166534]/20 scale-110' : ''}`}>
                        {done ? '✓' : i + 1}
                      </div>
                      <p className={`text-[10px] font-semibold text-center leading-tight whitespace-nowrap ${done ? 'text-[#166534]' : 'text-[#9b9ea4]'}`}>
                        {step === 'Out for Delivery' ? 'Out for\nDelivery' : step}
                      </p>
                    </div>
                    {i < WORKFLOW.length - 1 && (
                      <div className={`flex-1 h-0.5 mx-1 mb-5 ${i < currentStepIdx ? 'bg-[#166534]' : 'bg-[#e6e8ea]'}`} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* ── Left column (items + address) ─────────────────── */}
          <div className="lg:col-span-2 space-y-5">

            {/* Items */}
            <SectionCard icon={BsBoxSeam} title={`Items (${details?.items?.length ?? order.items_count ?? 0})`}>
              {detailLoading ? <Spinner /> : (
                items.length === 0
                  ? <p className="px-5 py-6 text-[13px] text-[#76777d] text-center">No item details available.</p>
                  : <div className="divide-y divide-[#e6e8ea]">
                    {items.map((item, i) => (
                      <div key={item.id ?? i} className="flex items-center gap-4 px-5 py-3.5">
                        <div className="w-12 h-12 rounded-lg bg-[#f2f4f6] flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {item.image
                            ? <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                            : <span className="text-xl">📦</span>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-semibold text-[#191c1e] truncate">
                            {item.name ?? item.product_name ?? 'Product'}
                          </p>
                          {item.sku && <p className="text-[11px] text-[#76777d] mt-0.5">SKU: {item.sku}</p>}
                          {item.variant && <p className="text-[11px] text-[#76777d]">Variant: {item.variant}</p>}
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-[12px] text-[#76777d]">
                            {item.unit_price_display ? `${item.unit_price_display} x ` : ''}Qty: {item.quantity ?? item.qty ?? 1}
                          </p>
                          <p className="text-[13px] font-bold text-[#191c1e]">
                            {item.line_total_display || (() => {
                              const raw = item.line_total ?? item.line_subtotal ?? item.price ?? item.unit_price;
                              return raw ? `${order.currency ?? 'AED'} ${parseFloat(raw).toFixed(2)}` : '—';
                            })()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
              )}
            </SectionCard>

            {/* Delivery address */}
            <SectionCard icon={BsGeoAlt} title="Delivery Address">
              {detailLoading ? <Spinner /> : (
                <div className="p-5">
                  {shippingAddr ? (
                    <div className="space-y-1 text-[13px] text-[#45464d]">
                      {(shippingAddr.full_name || shippingAddr.name) && <p className="font-semibold text-[#191c1e]">{shippingAddr.full_name || shippingAddr.name}</p>}
                      {(shippingAddr.address_line1 || shippingAddr.address) && <p>{shippingAddr.address_line1 || shippingAddr.address}</p>}
                      {shippingAddr.address_line2 && <p>{shippingAddr.address_line2}</p>}
                      {(shippingAddr.city || shippingAddr.state || shippingAddr.postal_code) && (
                        <p>{[shippingAddr.city, shippingAddr.state, shippingAddr.postal_code].filter(Boolean).join(', ')}</p>
                      )}
                      {shippingAddr.country && <p>{shippingAddr.country}</p>}
                      {shippingAddr.phone && (
                        <p className="flex items-center gap-1.5 mt-2 text-[#166534] font-medium">
                          📞 {shippingAddr.phone}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1 text-[13px] text-[#45464d]">
                      <p className="font-semibold text-[#191c1e]">{order.name}</p>
                      <p className="text-[#76777d]">{order.email}</p>
                    </div>
                  )}
                </div>
              )}
            </SectionCard>

            {/* Timeline */}
            <SectionCard icon={BsClock} title="Order Timeline">
              {timelineLoading ? <Spinner /> : (
                <div className="p-5">                  {hasApiTimeline ? (
                  /* API-provided timeline with actor info */
                  <div className="relative">
                    <div className="absolute left-[9px] top-2 bottom-2 w-px bg-[#e6e8ea]" />
                    <ul className="space-y-5">
                      {finalTimeline.map((event, i) => {
                        const actor = getEventActorDisplay(event);

                        const isCompleted = event.at != null || (event.state && event.state !== 'skipped') || event.timestamp;
                        const bgColor = isCompleted ? 'bg-[#166534]' : 'bg-[#e6e8ea]';
                        const textColor = isCompleted ? 'text-white' : 'text-transparent';
                        const titleColor = isCompleted ? 'text-[#191c1e]' : 'text-[#9b9ea4]';

                        return (
                          <li key={i} className="relative pl-7">
                            <div className={`absolute left-0 top-1 w-[18px] h-[18px] rounded-full ${bgColor} flex items-center justify-center ring-4 ring-white text-[9px] ${textColor}`}>✓</div>
                            <div className="flex items-start justify-between gap-2 flex-wrap">
                              <p className={`text-[13px] font-bold ${titleColor}`}>
                                {event.status ?? event.title ?? event.label ?? event.event_type}
                              </p>
                              <p className="text-[11px] text-[#76777d] whitespace-nowrap">
                                {event.at ? fmtDateTime(event.at) : (event.timestamp || event.created_at || event.date ? fmtDateTime(event.timestamp ?? event.created_at ?? event.date) : 'Awaiting')}
                              </p>
                            </div>
                            {actor && (
                              <p className="text-[11px] text-[#76777d] mt-0.5 flex items-center gap-1">
                                <span>👤</span> by <span className="font-semibold text-[#45464d]">{actor}</span>
                              </p>
                            )}
                            {event.note && <p className="text-[11px] text-[#45464d] mt-0.5 italic bg-[#f7f9fb] px-2 py-1 rounded border border-[#e6e8ea]">{event.note}</p>}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : (
                  /* Static fallback timeline */
                  <div className="relative">
                    <div className="absolute left-[9px] top-2 bottom-2 w-px bg-[#e6e8ea]" />
                    <ul className="space-y-5">
                      {WORKFLOW.map((step, i) => {
                        const done = i <= currentStepIdx;
                        const active = i === currentStepIdx;
                        return (
                          <li key={step} className="relative pl-7">
                            <div className={`absolute left-0 top-1 w-[18px] h-[18px] rounded-full flex items-center justify-center ring-4 ring-white text-[9px] ${done ? 'bg-[#166534] text-white' : 'bg-[#e6e8ea] text-[#9b9ea4]'}`}>
                              {done ? '✓' : '○'}
                            </div>
                            <p className={`text-[13px] font-bold ${done ? 'text-[#191c1e]' : 'text-[#9b9ea4]'}`}>{step}</p>
                            <p className={`text-[11px] mt-0.5 ${active ? 'text-[#166534] font-semibold' : 'text-[#76777d]'}`}>
                              {done ? 'Completed' : 'Awaiting'}
                            </p>
                          </li>
                        );
                      })}
                      {orderStatus === 'Cancelled' && (
                        <li className="relative pl-7">
                          <div className="absolute left-0 top-1 w-[18px] h-[18px] rounded-full bg-red-500 ring-4 ring-white flex items-center justify-center text-[9px] text-white">✕</div>
                          <p className="text-[13px] font-bold text-red-600">Cancelled</p>
                        </li>
                      )}
                    </ul>
                  </div>
                )}
                </div>
              )}
            </SectionCard>

          </div>
          <div className="space-y-5">

            {/* Order summary */}
            <SectionCard icon={MdOutlineInventory2} title="Order Summary">
              <div className="p-5 space-y-2.5">
                {[
                  { label: 'Subtotal', val: order.subtotal },
                  {
                    label: 'Shipping Amount',
                    val: (() => {
                      const charge = details?.delivery_charge || details?.shipping_amount || details?.shipping_fee;
                      if (charge != null && charge !== '') {
                        const parsed = parseFloat(charge);
                        if (!isNaN(parsed)) return `${order.currency ?? 'AED'} ${parsed.toFixed(2)}`;
                      }
                      return order.shipping;
                    })()
                  },
                  { label: 'Tax', val: details?.tax_amount != null && details?.tax_amount !== '' ? `${order.currency ?? 'AED'} ${parseFloat(details.tax_amount).toFixed(2)}` : order.tax },
                ].map(({ label, val }) => (
                  <div key={label} className="flex justify-between text-[13px] text-[#45464d]">
                    <span>{label}</span>
                    <span className="font-mono">{val}</span>
                  </div>
                ))}
                <div className="pt-3 mt-1 border-t border-dashed border-[#e6e8ea] flex justify-between items-center">
                  <span className="text-[14px] font-bold text-[#191c1e]">Total</span>
                  <span className="text-[16px] font-black text-[#191c1e] font-mono">{details?.total != null ? `${order.currency ?? 'AED'} ${parseFloat(details.total).toFixed(2)}` : order.total}</span>
                </div>
              </div>
            </SectionCard>

            {/* Payment */}
            <SectionCard icon={MdOutlinePayment} title="Payment"
              action={
                !paymentVerified && orderStatus !== 'Cancelled' ? (
                  <button onClick={handleVerify} disabled={verifyLoading}
                    className="text-[11px] font-bold text-white bg-[#166534] px-2.5 py-1 rounded-lg hover:bg-green-800 disabled:opacity-50 transition-colors">
                    {verifyLoading ? 'Verifying…' : 'Verify'}
                  </button>
                ) : null
              }>
              <div className="p-5 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[12px] text-[#76777d]">Method</span>
                  <span className="text-[13px] font-semibold text-[#191c1e] capitalize">{paymentMethod}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[12px] text-[#76777d]">Status</span>
                  <span className={`text-[11px] font-bold px-2.5 py-[3px] rounded-full ${orderStatus === 'Cancelled'
                    ? 'bg-red-100 text-red-700'
                    : paymentVerified
                      ? 'bg-green-100 text-green-700'
                      : 'bg-amber-100 text-amber-700'
                    }`}>
                    {orderStatus === 'Cancelled' ? 'Voided' : paymentVerified ? 'Verified' : paymentStatus}
                  </span>
                </div>
              </div>
            </SectionCard>

            {/* Customer */}
            <SectionCard icon={BsPerson} title="Customer">
              <div className="p-5 space-y-2">
                <p className="text-[14px] font-semibold text-[#191c1e]">{details?.customer?.first_name ? `${details.customer.first_name} ${details.customer.last_name || ''}`.trim() : order.name}</p>
                <p className="text-[12px] text-[#76777d]">{details?.customer?.email || order.email}</p>
                {(details?.customer_phone || details?.customer?.phone) && (
                  <p className="text-[12px] text-[#166534]">📞 {details.customer_phone || details?.customer?.phone}</p>
                )}
              </div>
            </SectionCard>

          </div>
        </div>

        {/* Status Change History (Full Width) */}
        {(apiStatusHistory.length > 0 || statusLog.length > 0) && (
          <SectionCard icon={BsClock} title="Status Change History">
            <div className="divide-y divide-[#e6e8ea]">
              {(apiStatusHistory.length > 0 ? apiStatusHistory : statusLog).map((entry, i) => (
                <div key={i} className="flex items-start gap-3 px-5 py-3">
                  <div className="w-5 h-5 rounded-full bg-[#e6e8ea] flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 rounded-full bg-[#166534]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="text-[13px] font-semibold text-[#191c1e]">
                        {entry.message ? (
                          <span>{entry.message}</span>
                        ) : (
                          <>
                            <span className="text-[#76777d] font-normal">{entry.from}</span>
                            {' → '}
                            <span className="text-[#166534]">{entry.to}</span>
                          </>
                        )}
                      </p>
                      <p className="text-[11px] text-[#76777d] whitespace-nowrap">{entry.changed_at ? fmtDateTime(entry.changed_at) : entry.timestamp}</p>
                    </div>
                    <p className="text-[11px] text-[#76777d] mt-0.5 flex items-center gap-1">
                      <span>👤</span> by <span className="font-semibold text-[#45464d]">{getUpdaterRoleOrName(entry)}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        )}
      </div>

      {/* ── Update Status Modal ──────────────────────────────────── */}
      {showModal && (
        <UpdateStatusModal
          currentStatus={orderStatus}
          orderId={order.order_id}
          onClose={() => setShowModal(false)}
          onUpdated={handleStatusUpdated}
        />
      )}

      {/* ── Verify Payment Modal ─────────────────────────────────── */}
      {showVerifyModal && (
        <VerifyPaymentModal
          order={order}
          onClose={() => setShowVerifyModal(false)}
          onVerified={() => setPaymentVerified(true)}
        />
      )}
    </div>
  );
}
