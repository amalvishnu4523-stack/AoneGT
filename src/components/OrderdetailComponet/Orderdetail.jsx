import { useState, useEffect } from "react";
import { AiOutlineCloseCircle } from "react-icons/ai";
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

// Linked directly to EXACT STATUS_CONFIG keys for strict equality checking
const TIMELINE_STEPS = [
  { status: "Pending",          label: "Order Placed",     time: "May 28, 2026 · 14:32", alwaysTrue: true },
  { status: "Confirmed",        label: "Payment Verified", time: "May 28, 2026 · 14:45", alwaysTrue: true },
  { status: "Packed",           label: "Packed",           time: "May 29, 2026 · 09:12" },
  { status: "Out for Delivery", label: "Out for Delivery", time: "May 30, 2026 · 08:30" },
  { status: "Delivered",        label: "Delivered",         time: "May 31, 2026 · 12:45" },
];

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

  const handleUpdate = () => {
    setLoading(true);
    setTimeout(() => {
      onUpdate(selected);
      setLoading(false);
      onClose();
    }, 400); 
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
            {loading ? "Updating..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION VIEW
// ============================================================================
export default function OrderDetail({ order, onClose }) {
  const [orderStatus, setOrderStatus] = useState("Pending");
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (order?.status) {
      setOrderStatus(order.status);
    }
  }, [order?.id, order?.status]); 

  if (!order) return null;

  return (
    <div className="h-full bg-slate-100 font-sans p-4 md:p-8 overflow-y-scroll">
         <button 
            type="button"
            onClick={onClose}
            className="absolute top-8 right-14 text-red-600 hover:text-red-600 active:scale-95 "
            // className="text-slate-400 hover:text-slate-900 bg-white hover:bg-slate-200 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold shadow-sm active:scale-95"
          >
            <AiOutlineCloseCircle size={30} />
          </button>
      <div className="max-w-7xl mx-auto">
        
        {/* Breadcrumb Navigation & Close Button Header */}
        <div className="flex justify-between items-center mb-5">
          <nav className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 font-semibold uppercase tracking-wider">Sales</span>
            <span className="text-slate-300">›</span>
            <span className="text-slate-400 font-semibold uppercase tracking-wider">Order Management</span>
            <span className="text-slate-300">›</span>
            <span className="text-teal-600 font-bold uppercase tracking-wider">{order.id}</span>
          </nav>
          
         {/* jjjjjjjjjjjjjj */}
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
            <button type="button" className="px-3.5 py-2 border border-slate-200 bg-white text-slate-700 text-sm font-semibold rounded-xl hover:bg-slate-50 flex items-center gap-2 active:scale-95">
              ↓ Generate Invoice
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

        {/* Dashboard Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Main Content (Left Column) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Items Summary */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 px-6 py-3.5 border-b border-slate-200">
                <h3 className="font-bold text-slate-900 text-sm">Items Summary ({order.items?.length || 0})</h3>
              </div>
              <div className="divide-y divide-slate-100">
                {order.items?.map((item, i) => (
                  <div key={i} className="p-5 flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center text-xl font-bold shrink-0 text-slate-500">
                      {item.icon === 'package_2' ? '📦' : item.icon === 'memory' ? '💾' : item.icon === 'keyboard' ? '⌨️' : item.icon === 'mouse' ? '🖱️' : '🔌'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-slate-900 text-sm truncate">{item.name}</h4>
                      <p className="text-slate-400 text-xs mt-0.5">SKU: {item.sku}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-slate-400 text-xs">Qty: {item.qty}</p>
                      <p className="font-black text-slate-900 text-base">{item.price}</p>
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
                      <span className="font-mono">{order.subtotal}</span>
                    </div>
                    <div className="flex justify-between text-sm text-slate-500">
                      <span>Delivery Fee</span>
                      <span className="font-mono">{order.shipping}</span>
                    </div>
                    <div className="flex justify-between text-sm text-slate-500">
                      <span>Tax Metrics</span>
                      <span className="font-mono">{order.tax}</span>
                    </div>
                    <div className="pt-3 mt-1 border-t border-dashed border-slate-200 flex justify-between items-center">
                      <span className="font-bold text-slate-900">Total</span>
                      <span className="font-black text-xl text-slate-900 font-mono">{order.total}</span>
                    </div>
                  </div>
                </div>

                {/* Payment Verification */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="font-bold text-slate-900 text-sm mb-4">Payment Verification</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500">Status</span>
                      <span className={`px-2.5 py-0.5 text-white text-[10px] font-bold uppercase rounded-full tracking-wider ${orderStatus === 'Cancelled' ? 'bg-red-600' : 'bg-teal-600'}`}>
                        {orderStatus === 'Cancelled' ? 'Voided' : 'Verified'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500">Transaction ID</span>
                      <span className="font-mono text-xs font-medium text-slate-700">#TXN-{order.id?.replace('#', '')}-XYZ</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500">Gateway Portal</span>
                      <span className="text-xs font-bold text-slate-900">Stripe Integration</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Timeline */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="font-bold text-slate-900 text-sm mb-5">Status Tracking Line</h3>
                <div className="relative">
                  <div className="absolute left-[9px] top-2 bottom-2 w-px bg-slate-200" />
                  <ul className="space-y-5">
                    {TIMELINE_STEPS.map((step) => {
                      const currentStepIndex = TIMELINE_STEPS.findIndex(s => s.status === orderStatus);
                      const isDone = step.alwaysTrue || (currentStepIndex !== -1 && TIMELINE_STEPS.indexOf(step) <= currentStepIndex);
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
                            {isDone ? step.time : "Awaiting processing"}
                          </p>
                        </li>
                      );
                    })}

                    {/* Dynamic exception indicators */}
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
              </div>
            </div>
          </div>

          {/* Sidebar Info (Right Column) */}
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
                    {order.initials || '??'}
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
              </div>
            </div>

            {/* Shipping & Payment Address Modules */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h3 className="font-bold text-slate-900 text-sm mb-4">Shipping & Fulfillment</h3>
              <div className="mb-5">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Delivery Location Target</p>
                <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-700 leading-relaxed border border-slate-100">
                  Global Delivery Address Hub,<br />
                  Verified Shipment Dispatch Station Route,<br />
                  Region Control Zone.<br />
                  <span className="text-slate-400">Status: Dynamic Processing</span>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Payment Method</p>
                <div className="flex items-center gap-2.5 px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-teal-600">💳</span>
                  <span className="text-sm font-bold text-slate-900">Digital Gateway Check</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Portal Overlay Modal */}
      {showModal && (
        <UpdateStatusModal 
          currentStatus={orderStatus} 
          orderId={order.id}
          onUpdate={(status) => setOrderStatus(status)} 
          onClose={() => setShowModal(false)} 
        />
      )}
    </div>
  );
}