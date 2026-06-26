import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { IoClose } from 'react-icons/io5';
import { MdOutlineCheckCircle, MdOutlineCancel, MdOutlineKeyboardReturn } from 'react-icons/md';
import { BsBoxSeam, BsChatLeft, BsClock } from 'react-icons/bs';
import { HiOutlineCurrencyRupee } from 'react-icons/hi';
import {
  getReturnDetails,
  approveReturn,
  rejectReturn,
  processReturnRefund,
  getReturnLogs,
} from '../../services/returnService';

// ── Status colours ────────────────────────────────────────────────────────────
const STATUS_STYLES = {
  pending:   { bg: '#FFF7ED', text: '#9A3412' },
  approved:  { bg: '#F0FDF4', text: '#166534' },
  rejected:  { bg: '#FEF2F2', text: '#991B1B' },
  completed: { bg: '#EFF6FF', text: '#1E40AF' },
  synced:    { bg: '#F5F3FF', text: '#5B21B6' },
  refunded:  { bg: '#FDF4FF', text: '#86198F' },
};

const AVATAR_COLORS = ['#3B82F6','#8B5CF6','#EF4444','#10B981','#F59E0B','#EC4899','#06B6D4'];

// ── Helpers ───────────────────────────────────────────────────────────────────
const getInitials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? String(iso)
    : d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
};

const fmtDateTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return `${d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })} · ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}`;
};

// ── Normalise API detail response ─────────────────────────────────────────────
const normalise = (raw, row) => {
  if (!raw) return buildFromRow(row);
  return {
    id:            raw.return_id   ?? row?.id,
    returnId:      raw.return_id   ?? row?.returnId,
    customerName:  raw.customer_name  ?? row?.customerName  ?? '—',
    customerEmail: raw.customer_email ?? row?.customerEmail ?? '—',
    orderCode:     raw.order_code  ?? row?.orderNumber ?? '—',
    status:        raw.status      ?? row?.status      ?? 'pending',
    statusLabel:   raw.status_label ?? raw.status ?? '—',
    reason:        raw.return_reason_label ?? raw.return_reason ?? row?.reason ?? '—',
    customerNote:  raw.return_reason_detail ?? raw.note ?? '',
    refundAmount:  raw.refund_amount ? `${raw.currency ?? 'AED'} ${parseFloat(raw.refund_amount).toLocaleString()}` : '—',
    requestedOn:   fmtDate(raw.created_at) || row?.requestedOn,
    // Lines (returned items) from `lines` array
    items: (raw.lines ?? raw.items ?? []).map(l => ({
      id:       l.id,
      name:     l.order_item?.product_name ?? l.name ?? 'Item',
      sku:      l.order_item?.sku ?? l.sku ?? '—',
      quantity: l.quantity ?? 1,
      price:    l.line_subtotal_display ?? (l.line_subtotal ? `AED ${l.line_subtotal}` : '—'),
    })),
    actionLog: (raw.logs ?? raw.action_log ?? raw.history ?? []).map(l => ({
      actor:     l.actor ?? l.admin_name ?? l.performed_by ?? 'System',
      action:    l.action ?? l.event ?? l.status ?? '—',
      timestamp: fmtDateTime(l.timestamp ?? l.created_at ?? l.date),
      note:      l.note ?? l.reason ?? '',
    })),
  };
};

// Build display object from the list-row data when API isn't available
const buildFromRow = (row) => ({
  id:            row?.id,
  returnId:      row?.returnId ?? row?.id,
  customerName:  row?.customerName  ?? '—',
  customerEmail: row?.customerEmail ?? '—',
  orderCode:     row?.orderNumber   ?? '—',
  status:        row?.status        ?? 'pending',
  statusLabel:   row?.statusLabel   ?? row?.status ?? '—',
  reason:        row?.reason        ?? '—',
  customerNote:  '',
  refundAmount:  row?.refundAmount  ?? '—',
  requestedOn:   row?.requestedOn   ?? '—',
  items: row?.itemsSummary
    ? [{ id: 1, name: row.itemsSummary, sku: '—', quantity: 1, price: '—' }]
    : [],
  actionLog: [{ actor: 'System', action: 'Return request submitted', timestamp: row?.requestedOn ?? '—', note: '' }],
});

// ── Shared mini components ────────────────────────────────────────────────────
function StatusPill({ status, label }) {
  const s = STATUS_STYLES[status?.toLowerCase()] ?? { bg: '#F2F4F6', text: '#45464D' };
  return (
    <span style={{ backgroundColor: s.bg, color: s.text }}
      className="text-[11px] font-semibold px-2.5 py-[3px] rounded-full whitespace-nowrap">
      {label || status}
    </span>
  );
}

function SectionHead({ icon: Icon, title, right }) {
  return (
    <div className="px-4 py-2.5 bg-[#f7f9fb] border-b border-[#e6e8ea] flex items-center gap-2">
      {Icon && <Icon size={14} className="text-[#45464d] flex-shrink-0" />}
      <span className="text-[13px] font-semibold text-[#191c1e]">{title}</span>
      {right && <span className="ml-auto text-[11px] text-[#76777d]">{right}</span>}
    </div>
  );
}

function Spinner() {
  return <div className="flex justify-center py-10"><div className="w-5 h-5 border-2 border-[#3980f4] border-t-transparent rounded-full animate-spin" /></div>;
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ReturnDetails({ returnRow, isOpen, avatarIndex, onClose, onStatusChange }) {
  const [detail, setDetail]               = useState(null);
  const [loading, setLoading]             = useState(false);
  const [actionModal, setActionModal]     = useState(null); // 'approve'|'reject'|'refund'
  const [actionNote, setActionNote]       = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError]     = useState(null);

  // Fetch detail + logs when drawer opens
  useEffect(() => {
    if (!isOpen || !returnRow) return;
    setDetail(buildFromRow(returnRow)); // show immediately from row data
    setActionModal(null);
    setActionNote('');
    setActionError(null);

    const id = returnRow.returnId ?? returnRow.id;
    setLoading(true);

    Promise.all([
      getReturnDetails(id).catch(() => null),
      getReturnLogs(id).catch(() => null),
    ]).then(([rawDetail, rawLogs]) => {
      const enriched = normalise(rawDetail, returnRow);
      if (rawLogs) {
        const logs = (rawLogs.logs ?? rawLogs.results ?? rawLogs ?? []).map(l => ({
          actor:     l.actor ?? l.admin_name ?? l.performed_by ?? 'System',
          action:    l.action ?? l.event ?? l.status ?? '—',
          timestamp: fmtDateTime(l.timestamp ?? l.created_at ?? l.date),
          note:      l.note ?? l.reason ?? '',
        }));
        if (logs.length > 0) enriched.actionLog = logs;
      }
      setDetail(enriched);
    }).finally(() => setLoading(false));
  }, [returnRow?.id, isOpen]); // eslint-disable-line

  // Scroll lock
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Submit action
  const submitAction = async () => {
    if (!actionModal || !detail) return;
    const statusMap = { approve: 'Approved', reject: 'Rejected', refund: 'Refunded' };
    const newStatus = statusMap[actionModal];
    setActionLoading(true);
    setActionError(null);
    try {
      if (actionModal === 'approve')
        await approveReturn(detail.returnId, actionNote.trim() ? { note: actionNote.trim() } : {});
      else if (actionModal === 'reject')
        await rejectReturn(detail.returnId, actionNote.trim() ? { reason: actionNote.trim() } : {});
      else if (actionModal === 'refund')
        await processReturnRefund(detail.returnId, {});

      // Refresh logs
      const rawLogs = await getReturnLogs(detail.returnId).catch(() => null);
      const freshLogs = rawLogs
        ? (rawLogs.logs ?? rawLogs.results ?? rawLogs ?? []).map(l => ({
            actor:     l.actor ?? l.admin_name ?? 'Admin',
            action:    l.action ?? l.event ?? l.status ?? '—',
            timestamp: fmtDateTime(l.timestamp ?? l.created_at),
            note:      l.note ?? l.reason ?? '',
          }))
        : null;

      const newLog = {
        actor:     'Admin',
        action:    actionModal === 'approve' ? 'Return approved' : actionModal === 'reject' ? 'Return rejected' : 'Refund initiated',
        timestamp: fmtDateTime(new Date().toISOString()),
        note:      actionNote.trim(),
      };

      setDetail(prev => ({
        ...prev,
        status:     newStatus.toLowerCase(),
        statusLabel: newStatus,
        actionLog:  freshLogs ?? [...(prev.actionLog ?? []), newLog],
      }));
      onStatusChange?.(detail.id, newStatus);
      setActionModal(null);
      setActionNote('');
    } catch (e) {
      setActionError(e?.response?.data?.detail ?? e?.response?.data?.message ?? 'Action failed. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  // Derived
  const bgColor      = AVATAR_COLORS[(avatarIndex ?? 0) % AVATAR_COLORS.length];
  const name         = detail?.customerName  ?? returnRow?.customerName  ?? '—';
  const status       = detail?.status        ?? returnRow?.status        ?? 'pending';
  const statusLabel  = detail?.statusLabel   ?? returnRow?.statusLabel   ?? status;
  const items        = detail?.items         ?? [];
  const actionLog    = detail?.actionLog     ?? [];
  // Show approve/reject unless already in a terminal state
  const TERMINAL = ['approved', 'rejected', 'completed', 'refunded'];
  const isTerminal = TERMINAL.includes(status?.toLowerCase()) || TERMINAL.includes(statusLabel?.toLowerCase());
  const canAct    = !isTerminal;
  const canRefund = ['approved', 'completed'].includes(status?.toLowerCase()) ||
                    ['approved', 'completed'].includes(statusLabel?.toLowerCase());

  return createPortal(
    <>
      {/* Backdrop */}
      <div onClick={onClose} className="fixed inset-0 z-[9998] bg-black/40"
        style={{ opacity: isOpen ? 1 : 0, pointerEvents: isOpen ? 'auto' : 'none', transition: 'opacity 250ms' }} />

      {/* Drawer — slides in from right */}
      <div className="fixed top-0 right-0 z-[9999] h-full w-[580px] max-w-full bg-white shadow-2xl flex flex-col"
        style={{ transform: isOpen ? 'translateX(0)' : 'translateX(100%)', transition: 'transform 300ms ease', fontFamily: 'Inter, sans-serif' }}>

        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#e6e8ea] flex-shrink-0">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-bold text-white flex-shrink-0"
            style={{ backgroundColor: bgColor }}>
            {getInitials(name)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[15px] font-bold text-[#191c1e] truncate">{name}</span>
              <StatusPill status={status} label={statusLabel} />
            </div>
            <p className="text-[11px] text-[#76777d] font-mono mt-0.5">
              Return #{detail?.id ?? returnRow?.id} · Order {detail?.orderCode ?? returnRow?.orderNumber ?? '—'}
            </p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#f2f4f6] text-[#76777d] flex-shrink-0">
            <IoClose size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#f7f9fb]">
          {loading && <div className="flex items-center gap-2 text-[12px] text-[#76777d] bg-white border border-[#e6e8ea] rounded-xl px-4 py-2.5">
            <div className="w-3.5 h-3.5 border-2 border-[#3980f4] border-t-transparent rounded-full animate-spin flex-shrink-0" />
            Loading details…
          </div>}

          {/* Items being returned */}
          <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
            <SectionHead icon={BsBoxSeam} title="Items being returned"
              right={`${items.length} item${items.length !== 1 ? 's' : ''}`} />
            {items.length === 0
              ? <p className="p-4 text-[13px] text-[#76777d]">No item details available.</p>
              : <div className="divide-y divide-[#e6e8ea]">
                  {items.map((item, i) => (
                    <div key={item.id ?? i} className="flex items-center gap-4 px-4 py-3">
                      <div className="w-11 h-11 rounded-lg bg-[#f2f4f6] flex items-center justify-center flex-shrink-0 text-xl">📦</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-semibold text-[#191c1e] truncate">{item.name}</p>
                        <p className="text-[11px] text-[#76777d] font-mono mt-0.5">SKU: {item.sku}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-[12px] text-[#76777d]">Qty: {item.quantity}</p>
                        <p className="text-[13px] font-semibold text-[#191c1e]">{item.price}</p>
                      </div>
                    </div>
                  ))}
                </div>
            }
          </div>

          {/* Reason & notes */}
          <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
            <SectionHead icon={BsChatLeft} title="Reason & notes" />
            <div className="p-4 space-y-3">
              <div>
                <p className="text-[11px] text-[#76777d] mb-0.5">Reason for return</p>
                <p className="text-[13px] font-semibold text-[#191c1e]">{detail?.reason || '—'}</p>
              </div>
              {detail?.customerNote && (
                <div>
                  <p className="text-[11px] text-[#76777d] mb-1">Customer note</p>
                  <div className="bg-[#f7f9fb] border border-[#e6e8ea] rounded-lg px-3 py-2.5 text-[13px] text-[#45464d] leading-relaxed">
                    {detail.customerNote}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div>
                  <p className="text-[11px] text-[#76777d] mb-0.5">Requested on</p>
                  <p className="text-[13px] font-semibold text-[#191c1e]">{detail?.requestedOn || '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#76777d] mb-0.5">Refund amount</p>
                  <p className="text-[13px] font-semibold text-[#191c1e]">{detail?.refundAmount || '—'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          {(canAct || canRefund) && (
            <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
              <SectionHead icon={MdOutlineKeyboardReturn} title="Actions" />
              <div className="p-4 flex flex-wrap gap-3">
                {canAct && (
                  <>
                    <button onClick={() => { setActionModal('approve'); setActionError(null); setActionNote(''); }}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-[13px] font-semibold rounded-lg hover:bg-green-700 transition-colors">
                      <MdOutlineCheckCircle size={15} /> Approve return
                    </button>
                    <button onClick={() => { setActionModal('reject'); setActionError(null); setActionNote(''); }}
                      className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 border border-red-200 text-[13px] font-semibold rounded-lg hover:bg-red-100 transition-colors">
                      <MdOutlineCancel size={15} /> Reject return
                    </button>
                  </>
                )}
                {canRefund && (
                  <button onClick={() => { setActionModal('refund'); setActionError(null); setActionNote(''); }}
                    className="flex items-center gap-2 px-4 py-2 bg-violet-50 text-violet-700 border border-violet-200 text-[13px] font-semibold rounded-lg hover:bg-violet-100 transition-colors">
                    <HiOutlineCurrencyRupee size={15} /> Process refund
                    <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">NEW</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Action log */}
          <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
            <SectionHead icon={BsClock} title="Action log"
              right={`${actionLog.length} event${actionLog.length !== 1 ? 's' : ''}`} />
            {actionLog.length === 0
              ? <p className="p-4 text-[13px] text-[#76777d]">No actions logged yet.</p>
              : <ul className="divide-y divide-[#e6e8ea]">
                  {actionLog.map((log, i) => (
                    <li key={i} className="flex items-start gap-3 px-4 py-3">
                      <div className="w-5 h-5 rounded-full bg-[#e6e8ea] flex items-center justify-center flex-shrink-0 mt-0.5">
                        <div className="w-2 h-2 rounded-full bg-[#3980f4]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <p className="text-[13px] font-semibold text-[#191c1e]">{log.action}</p>
                          <p className="text-[11px] text-[#76777d] whitespace-nowrap">{log.timestamp}</p>
                        </div>
                        <p className="text-[11px] text-[#76777d] mt-0.5">by {log.actor}</p>
                        {log.note && (
                          <p className="text-[12px] text-[#45464d] mt-1 bg-[#f7f9fb] px-2 py-1 rounded border border-[#e6e8ea]">
                            {log.note}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
            }
          </div>
        </div>
      </div>

      {/* Action confirmation modal */}
      {actionModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden" style={{ fontFamily: 'Inter, sans-serif' }}>
            <div className="px-6 py-4 border-b border-[#e6e8ea] flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-bold text-[#191c1e]">
                  {actionModal === 'approve' ? 'Approve Return' : actionModal === 'reject' ? 'Reject Return' : 'Process Refund'}
                </h3>
                <p className="text-[11px] text-[#76777d] mt-0.5 font-mono">Return #{detail?.id} · {name}</p>
              </div>
              <button onClick={() => setActionModal(null)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#f2f4f6] text-[#76777d]">
                <IoClose size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {actionError && <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-[12px] text-red-700 font-medium">{actionError}</div>}
              {actionModal === 'refund' && (
                <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5">
                  <span className="text-amber-500 mt-0.5">⚠</span>
                  <div>
                    <p className="text-[12px] font-semibold text-amber-800">Refund processing — client sign-off pending</p>
                    <p className="text-[11px] text-amber-700 mt-0.5">This is a <strong>[NEW]</strong> feature. Confirm with client before proceeding.</p>
                  </div>
                </div>
              )}
              <div>
                <label className="text-[12px] font-semibold text-[#45464d] mb-1.5 block">
                  {actionModal === 'approve' ? 'Note (optional) — logged with your name' :
                   actionModal === 'reject'  ? 'Reason for rejection (required)' :
                                               'Refund note (optional)'}
                </label>
                <textarea rows={3} value={actionNote} onChange={e => setActionNote(e.target.value)}
                  placeholder={actionModal === 'approve' ? 'Add any internal notes…' : actionModal === 'reject' ? 'Explain why this return is being rejected…' : 'Add refund reference or notes…'}
                  className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2.5 text-[13px] outline-none focus:border-[#3980f4] focus:ring-1 focus:ring-[#3980f4] resize-none" />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#e6e8ea] flex items-center justify-end gap-2">
              <button onClick={() => setActionModal(null)} className="px-4 py-2 text-[13px] font-semibold text-[#45464d] border border-[#c6c6cd] rounded-lg hover:bg-[#f2f4f6] transition-colors">
                Cancel
              </button>
              <button onClick={submitAction}
                disabled={actionLoading || (actionModal === 'reject' && !actionNote.trim())}
                className={`px-5 py-2 text-[13px] font-bold rounded-lg text-white transition-colors disabled:opacity-50 ${
                  actionModal === 'approve' ? 'bg-green-600 hover:bg-green-700' :
                  actionModal === 'reject'  ? 'bg-red-600 hover:bg-red-700'    :
                                              'bg-violet-600 hover:bg-violet-700'}`}>
                {actionLoading ? 'Processing…' :
                 actionModal === 'approve' ? 'Confirm Approval' :
                 actionModal === 'reject'  ? 'Confirm Rejection' : 'Confirm Refund'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
