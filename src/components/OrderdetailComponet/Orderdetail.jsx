import { useState, useEffect } from "react";
import { AiOutlineCloseCircle } from "react-icons/ai";
import {
  getOrderDetails,
  getOrderTimeline,
  updateOrderStatus,
  getOrderInvoice,
  verifyPayment,
} from "../../services/orderService";

// ============================================================================
// CONFIGURATION & CONSTANTS
// ============================================================================
const STATUS_CONFIG = {
  Pending:          { label: "Pending",          color: "bg-amber-100 text-amber-800",     dot: "bg-amber-400" },
  Confirmed:        { label: "Confirmed",        color: "bg-blue-100 text-blue-800",       dot: "bg-blue-400" },
  Packed:           { label: "Packed",           color: "bg-purple-100 text-purple-800",   dot: "bg-purple-400" },
  "Out for Delivery": { label: "In Transit",      color: "bg-teal-100 text-teal-800",       dot: "bg-teal-400" },
  Delivered:        { label: "Delivered",        color: "bg-emerald-100 text-emerald-800", dot: "bg-emerald-400" },
  Returned:         { label: "Returned",         color: "bg-slate-100 text-slate-600",     dot: "bg-slate-400" },
  Refunded:         { label: "Refunded",         color: "bg-pink-100 text-pink-800",       dot: "bg-pink-400" },
  Cancelled:        { label: "Cancelled",        color: "bg-red-100 text-red-800",         dot: "bg-red-400" },
};

const BORDER_COLORS = {
  Pending: "#f59e0b", Confirmed: "#3b82f6", Packed: "#a855f7",
  "Out for Delivery": "#14b8a6", Delivered: "#10b981", Returned: "#6b7280",
  Refunded: "#ec4899", Cancelled: "#ef4444",
};

const STATIC_TIMELINE_STEPS = [
  { status: "Pending",          label: "Order Placed",     alwaysTrue: true },
  { status: "Confirmed",        label: "Payment Verified", alwaysTrue: true },
  { status: "Packed",           label: "Packed" },
  { status: "Out for Delivery", label: "Out for Delivery" },
  { status: "Delivered",        label: "Delivered" },
];

// Format ISO → "Jun 03, 2026 · 14:32"
const fmtDateTime = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
  const time = d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
  return `${date} · ${time}`;
};

// ============================================================================
// SUB-COMPONENTS
// ============================================================================
function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.Delivered;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function UpdateStatusModal({ onClose, currentStatus, onUpdate, orderId }) {
  const [selected, setSelected] = useState(currentStatus);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);

  const handleUpdate = async () => {
    setLoading(true);
    setApiError(null);
    try {
      const payload = { status: selected };
      if (selected === "Cancelled" && reason.trim()) {
        payload.reason = reason.trim();
      }
      await updateOrderStatus(orderId, payload);
      onUpdate(selected);
      onClose();
    } catch (err) {
      console.error("Failed to update order status:", err);
      setApiError(
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Failed to update status. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const borderColor = BORDER_COLORS[selected] || "#cbd5e1";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(4,22,39,0.65)", backdropFilter: "blur(6px)" }}
    >
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-start">
          <div>
            <h2 className="text-base font-bold text-slate-900">Update Order Status</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-slate-500">Reference</span>
              <span className="font-mono text-xs bg-slate-800 text-slate-100 px-2 py-0.5 rounded">
                {orderId}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1.5 rounded-full"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[70vh]">
          {apiError && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700 font-medium">
              {apiError}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Target Status
            </label>
            <div className="relative">
              <select
                value={selected}
                onChange={e => setSelected(e.target.value)}
                className="w-full appearance-none bg-slate-50 border rounded-xl text-sm text-slate-900 py-2.5 px-3 pr-8 focus:outline-none focus:ring-2 focus:ring-teal-400"
                style={{ borderColor, boxShadow: `0 0 0 1px ${borderColor}20` }}
              >
                {Object.entries(STATUS_CONFIG).map(([val, cfg]) => (
                  <option key={val} value={val}>{cfg.label}</option>
                ))}
              </select>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none text-xs">▼</span>
            </div>
          </div>

          {selected === "Cancelled" && (
            <div>
              <label className="block text-xs font-semibold text-red-500 uppercase tracking-wider mb-2">
                Reason for Cancellation *
              </label>
              <textarea
                value={reason}
                onChange={e => setReason(e.target.value)}
                rows={3}
                placeholder="Explain why this order is being cancelled..."
                className="w-full bg-red-50 border border-red-200 rounded-xl text-sm text-slate-900 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
              />
            </div>
          )}

          {/* Quick Selection Buttons */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {Object.entries(STATUS_CONFIG).map(([val, cfg]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSelected(val)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${cfg.color} ${
                  selected === val ? "ring-2 ring-offset-1 ring-current scale-105" : "opacity-60 hover:opacity-100"
                }`}
              >
                {cfg.label}
              </button>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 text-slate-700 text-sm font-semibold rounded-xl hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleUpdate}
            disabled={loading}
            className="px-5 py-2 bg-teal-600 text-white text-sm font-bold rounded-xl hover:bg-teal-700 shadow-sm active:scale-95 disabled:opacity-50"
          >
            {loading ? "Updating…" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================
export default function OrderDetail({ order, onClose, onStatusChange }) {
  const [orderStatus, setOrderStatus] = useState(order?.status || "Pending");
  const [showModal, setShowModal] = useState(false);

  // ── Detailed order data (items, shipping address, etc.) ───────────────────
  const [details, setDetails]         = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError]   = useState(null);

  // ── Timeline data ─────────────────────────────────────────────────────────
  const [timelineEvents, setTimelineEvents] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  // ── Invoice / payment ─────────────────────────────────────────────────────
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [verifyLoading, setVerifyLoading]   = useState(false);
  const [paymentVerified, setPaymentVerified] = useState(
    order?.payment_status === "Verified" || order?.payment_status === "paid"
  );

  // Sync status when order changes
  useEffect(() => {
    if (order?.status) setOrderStatus(order.status);
    setPaymentVerified(
      order?.payment_status === "Verified" || order?.payment_status === "paid"
    );
  }, [order?.order_id, order?.status, order?.payment_status]);

  // Fetch full order details (items, address)
  useEffect(() => {
    if (!order?.order_id) return;
    setDetailsLoading(true);
    setDetailsError(null);
    getOrderDetails(order.order_id)
      .then((data) => setDetails(data))
      .catch((err) => {
        console.error("Failed to load order details:", err);
        setDetailsError("Could not load order details.");
      })
      .finally(() => setDetailsLoading(false));
  }, [order?.order_id]);

  // Fetch timeline
  useEffect(() => {
    if (!order?.order_id) return;
    setTimelineLoading(true);
    getOrderTimeline(order.order_id)
      .then((data) => {
        // Backend may return { results: [...] } or a plain array
        const events = Array.isArray(data) ? data : (data?.results ?? data?.timeline ?? []);
        setTimelineEvents(events);
      })
      .catch((err) => {
        console.error("Failed to load timeline:", err);
        setTimelineEvents([]);
      })
      .finally(() => setTimelineLoading(false));
  }, [order?.order_id]);

  // ── Invoice download ───────────────────────────────────────────────────────
  const handleGenerateInvoice = async () => {
    if (!order?.order_id) return;
    setInvoiceLoading(true);
    try {
      const data = await getOrderInvoice(order.order_id);
      // If the backend returns a URL, open it; otherwise create a blob
      if (data?.invoice_url) {
        window.open(data.invoice_url, "_blank");
      } else if (data instanceof Blob) {
        const url = URL.createObjectURL(data);
        const a = document.createElement("a");
        a.href = url;
        a.download = `invoice-${order.id}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error("Failed to generate invoice:", err);
      alert("Could not generate invoice. Please try again.");
    } finally {
      setInvoiceLoading(false);
    }
  };

  // ── Payment verification ───────────────────────────────────────────────────
  const handleVerifyPayment = async () => {
    if (!order?.order_id) return;
    setVerifyLoading(true);
    try {
      await verifyPayment(order.order_id, { verified: true });
      setPaymentVerified(true);
    } catch (err) {
      console.error("Failed to verify payment:", err);
      alert(
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Payment verification failed. Please try again."
      );
    } finally {
      setVerifyLoading(false);
    }
  };

  if (!order) return null;

  // Items come from the detailed fetch; fall back to the summary list on the order object
  const items = details?.items ?? order?.items ?? [];

  // Shipping address from detailed data
  const shippingAddress = details?.shipping_address ?? details?.address ?? null;

  // Payment method: prefer detailed, fall back to summary
  const paymentMethod =
    details?.payment_method ?? order?.payment_method ?? "—";
  const paymentStatus =
    details?.payment_status ?? order?.payment_status ?? "—";

  // ── Build timeline display ─────────────────────────────────────────────────
  // If we got real timeline events from the API, use them; otherwise fall back
  // to the static step-based display.
  const hasApiTimeline = timelineEvents.length > 0;

  return (
    <div className="h-full bg-slate-100 font-sans p-4 md:p-8 overflow-y-scroll">
      <button
        type="button"
        onClick={onClose}
        className="absolute top-8 right-14 text-red-600 hover:text-red-600 active:scale-95"
      >
        <AiOutlineCloseCircle size={30} />
      </button>

      <div className="max-w-7xl mx-auto">

        {/* Breadcrumb Navigation */}
        <div className="flex justify-between items-center mb-5">
          <nav className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 font-semibold uppercase tracking-wider">Sales</span>
            <span className="text-slate-300">›</span>
            <span className="text-slate-400 font-semibold uppercase tracking-wider">Order Management</span>
            <span className="text-slate-300">›</span>
            <span className="text-teal-600 font-bold uppercase tracking-wider">{order.id}</span>
          </nav>
        </div>

        {/* Action Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-7">
          <div>
            <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3 flex-wrap">
              Order {order.id}
              <StatusBadge status={orderStatus} />
            </h2>
            <p className="text-slate-400 text-sm mt-1">Placed on {order.date} via {order.store}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleGenerateInvoice}
              disabled={invoiceLoading}
              className="px-3.5 py-2 border border-slate-200 bg-white text-slate-700 text-sm font-semibold rounded-xl hover:bg-slate-50 flex items-center gap-2 active:scale-95 disabled:opacity-50"
            >
              {invoiceLoading ? "Generating…" : "↓ Generate Invoice"}
            </button>

            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="px-5 py-2 bg-teal-600 text-white text-sm font-bold rounded-xl hover:bg-teal-700 shadow-sm active:scale-95"
            >
              Update Status
            </button>
          </div>
        </div>

        {/* Details loading / error banner */}
        {detailsLoading && (
          <div className="mb-4 px-4 py-2.5 bg-blue-50 border border-blue-200 text-blue-700 text-xs font-medium rounded-xl">
            Loading order details…
          </div>
        )}
        {detailsError && (
          <div className="mb-4 px-4 py-2.5 bg-red-50 border border-red-200 text-red-700 text-xs font-medium rounded-xl">
            {detailsError}
          </div>
        )}

        {/* Dashboard Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Main Content (Left Column) */}
          <div className="lg:col-span-8 space-y-6">

            {/* Items Summary */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 px-6 py-3.5 border-b border-slate-200">
                <h3 className="font-bold text-slate-900 text-sm">
                  Items Summary ({items.length || order.items_count || 0})
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {detailsLoading && (
                  <div className="p-5 text-sm text-slate-400 text-center">Loading items…</div>
                )}
                {!detailsLoading && items.length === 0 && (
                  <div className="p-5 text-sm text-slate-400 text-center">No item details available.</div>
                )}
                {items.map((item, i) => (
                  <div key={item.id ?? i} className="p-5 flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center text-xl font-bold shrink-0 text-slate-500">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover rounded-xl" />
                      ) : (
                        "📦"
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-slate-900 text-sm truncate">{item.name ?? item.product_name ?? "Product"}</h4>
                      {(item.sku ?? item.product_code) && (
                        <p className="text-slate-400 text-xs mt-0.5">SKU: {item.sku ?? item.product_code}</p>
                      )}
                      {item.variant && (
                        <p className="text-slate-400 text-xs mt-0.5">Variant: {item.variant}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-slate-400 text-xs">Qty: {item.quantity ?? item.qty ?? 1}</p>
                      <p className="font-black text-slate-900 text-base">
                        {item.price
                          ? `${order.total?.split(" ")[0] || "$"} ${parseFloat(item.price).toFixed(2)}`
                          : "—"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Summary & Timeline Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-6">

                {/* Financial Summary */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="font-bold text-slate-900 text-sm mb-4">Financial Summary</h3>
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-sm text-slate-500">
                      <span>Subtotal</span>
                      <span className="font-mono">
                        {details?.subtotal
                          ? `${details.currency || order.total?.split(" ")[0] || "$"} ${parseFloat(details.subtotal).toFixed(2)}`
                          : order.subtotal}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm text-slate-500">
                      <span>Delivery Fee</span>
                      <span className="font-mono">
                        {details?.shipping_fee != null
                          ? `${details.currency || "$"} ${parseFloat(details.shipping_fee).toFixed(2)}`
                          : order.shipping}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm text-slate-500">
                      <span>Tax</span>
                      <span className="font-mono">
                        {details?.tax != null
                          ? `${details.currency || "$"} ${parseFloat(details.tax).toFixed(2)}`
                          : order.tax}
                      </span>
                    </div>
                    <div className="pt-3 mt-1 border-t border-dashed border-slate-200 flex justify-between items-center">
                      <span className="font-bold text-slate-900">Total</span>
                      <span className="font-black text-xl text-slate-900 font-mono">
                        {details?.total
                          ? `${details.currency || order.total?.split(" ")[0] || "$"} ${parseFloat(details.total).toFixed(2)}`
                          : order.total}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Payment Verification */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="font-bold text-slate-900 text-sm mb-4">Payment Verification</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500">Status</span>
                      <span
                        className={`px-2.5 py-0.5 text-white text-[10px] font-bold uppercase rounded-full tracking-wider ${
                          orderStatus === "Cancelled"
                            ? "bg-red-600"
                            : paymentVerified
                            ? "bg-teal-600"
                            : "bg-amber-500"
                        }`}
                      >
                        {orderStatus === "Cancelled"
                          ? "Voided"
                          : paymentVerified
                          ? "Verified"
                          : paymentStatus}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500">Payment Method</span>
                      <span className="font-mono text-xs font-medium text-slate-700 capitalize">
                        {paymentMethod}
                      </span>
                    </div>
                    {!paymentVerified && orderStatus !== "Cancelled" && (
                      <button
                        type="button"
                        onClick={handleVerifyPayment}
                        disabled={verifyLoading}
                        className="w-full mt-1 py-2 bg-teal-600 text-white text-xs font-bold rounded-xl hover:bg-teal-700 active:scale-95 disabled:opacity-50 transition-all"
                      >
                        {verifyLoading ? "Verifying…" : "Verify Payment"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Status Timeline */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="font-bold text-slate-900 text-sm mb-5">Status Tracking Line</h3>

                {timelineLoading && (
                  <p className="text-xs text-slate-400 text-center py-4">Loading timeline…</p>
                )}

                {/* API-driven timeline */}
                {!timelineLoading && hasApiTimeline && (
                  <div className="relative">
                    <div className="absolute left-[9px] top-2 bottom-2 w-px bg-slate-200" />
                    <ul className="space-y-5">
                      {timelineEvents.map((event, idx) => (
                        <li key={idx} className="relative pl-8">
                          <div className="absolute left-0 top-1 w-[18px] h-[18px] rounded-full flex items-center justify-center ring-4 ring-white text-[9px] bg-teal-600 text-white">
                            ✓
                          </div>
                          <p className="text-sm font-bold text-slate-900">
                            {event.status ?? event.title ?? event.label}
                          </p>
                          <p className="text-[11px] mt-0.5 text-slate-400">
                            {fmtDateTime(event.timestamp ?? event.created_at ?? event.date) ?? event.time ?? ""}
                          </p>
                          {event.note && (
                            <p className="text-[11px] mt-0.5 text-slate-500 italic">{event.note}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Fallback static step-based timeline */}
                {!timelineLoading && !hasApiTimeline && (
                  <div className="relative">
                    <div className="absolute left-[9px] top-2 bottom-2 w-px bg-slate-200" />
                    <ul className="space-y-5">
                      {STATIC_TIMELINE_STEPS.map((step) => {
                        const currentStepIndex = STATIC_TIMELINE_STEPS.findIndex(s => s.status === orderStatus);
                        const isDone = step.alwaysTrue || (currentStepIndex !== -1 && STATIC_TIMELINE_STEPS.indexOf(step) <= currentStepIndex);
                        const isActive = orderStatus === step.status;
                        return (
                          <li key={step.status} className="relative pl-8">
                            <div
                              className={`absolute left-0 top-1 w-[18px] h-[18px] rounded-full flex items-center justify-center ring-4 ring-white text-[9px] ${
                                isDone ? "bg-teal-600 text-white" : "bg-slate-200 text-slate-400"
                              }`}
                            >
                              {isDone ? "✓" : "○"}
                            </div>
                            <p className={`text-sm font-bold ${isDone ? "text-slate-900" : "text-slate-400"}`}>
                              {step.label}
                            </p>
                            <p className={`text-[11px] mt-0.5 ${isActive ? "text-teal-600 font-semibold" : "text-slate-400"}`}>
                              {isDone ? "Completed" : "Awaiting processing"}
                            </p>
                          </li>
                        );
                      })}

                      {/* Exception indicators */}
                      {["Cancelled", "Refunded", "Returned"].includes(orderStatus) && (
                        <li className="relative pl-8">
                          <div className="absolute left-0 top-1 w-[18px] h-[18px] rounded-full flex items-center justify-center ring-4 ring-white text-[9px] bg-red-600 text-white">
                            ✕
                          </div>
                          <p className="text-sm font-bold text-red-600 capitalize">
                            Order {STATUS_CONFIG[orderStatus]?.label || orderStatus}
                          </p>
                          <p className="text-[11px] mt-0.5 text-slate-500 font-medium">
                            Just now · Updated via Management Control
                          </p>
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar (Right Column) */}
          <div className="lg:col-span-4 space-y-6">

            {/* Customer Info */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-slate-900 text-sm">Customer Info</h3>
                <span className="text-teal-600 text-xs font-bold cursor-pointer hover:underline">View Profile</span>
              </div>
              <div className="flex items-center gap-3 mb-4">
                {order.avatar ? (
                  <img alt="User profile" src={order.avatar} className="w-11 h-11 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-bold text-sm shrink-0">
                    {order.initials || "??"}
                  </div>
                )}
                <div>
                  <p className="font-bold text-slate-900 text-sm">{order.name}</p>
                  <p className="text-slate-400 text-xs">Customer Account</p>
                </div>
              </div>
              <div className="space-y-2.5 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2.5 text-sm text-slate-700 truncate">
                  <span className="text-slate-400 text-base">✉</span>
                  {order.email}
                </div>
                {(details?.customer_phone ?? details?.phone) && (
                  <div className="flex items-center gap-2.5 text-sm text-slate-700">
                    <span className="text-slate-400 text-base">📞</span>
                    {details.customer_phone ?? details.phone}
                  </div>
                )}
              </div>
            </div>

            {/* Shipping & Payment */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h3 className="font-bold text-slate-900 text-sm mb-4">Shipping & Fulfillment</h3>
              <div className="mb-5">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Delivery Address</p>
                <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-700 leading-relaxed border border-slate-100">
                  {shippingAddress ? (
                    <>
                      {shippingAddress.full_name && <p className="font-semibold">{shippingAddress.full_name}</p>}
                      {shippingAddress.address_line1 && <p>{shippingAddress.address_line1}</p>}
                      {shippingAddress.address_line2 && <p>{shippingAddress.address_line2}</p>}
                      <p>
                        {[shippingAddress.city, shippingAddress.state, shippingAddress.postal_code]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                      {shippingAddress.country && <p>{shippingAddress.country}</p>}
                      {shippingAddress.phone && (
                        <p className="text-slate-400 mt-1">📞 {shippingAddress.phone}</p>
                      )}
                    </>
                  ) : detailsLoading ? (
                    <span className="text-slate-400">Loading address…</span>
                  ) : (
                    <span className="text-slate-400">No shipping address on record.</span>
                  )}
                </div>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Payment Method</p>
                <div className="flex items-center gap-2.5 px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-teal-600">💳</span>
                  <span className="text-sm font-bold text-slate-900 capitalize">{paymentMethod}</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Update Status Modal */}
      {showModal && (
        <UpdateStatusModal
          currentStatus={orderStatus}
          orderId={order.order_id ?? order.id}
          onUpdate={(status) => {
            setOrderStatus(status);
            // Notify parent (OrderManagement) so the table row badge updates too
            if (onStatusChange) onStatusChange(order.order_id, status);
          }}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}