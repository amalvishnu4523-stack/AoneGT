import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { IoClose } from 'react-icons/io5';
import { BsPerson, BsReceipt, BsCreditCard2Front } from 'react-icons/bs';
import { MdOutlineShoppingCart, MdOutlineTag } from 'react-icons/md';
import { HiOutlineExternalLink } from 'react-icons/hi';
import { getTransactionDetails } from '../../services/transactionService';

// ── Status styles ─────────────────────────────────────────────────────────────
const STATUS_STYLES = {
  success:   { bg: '#F0FDF4', text: '#166534' },
  completed: { bg: '#F0FDF4', text: '#166534' },
  pending:   { bg: '#FFF7ED', text: '#9A3412' },
  failed:    { bg: '#FEF2F2', text: '#991B1B' },
  refunded:  { bg: '#FDF4FF', text: '#86198F' },
  cancelled: { bg: '#FEF2F2', text: '#991B1B' },
};   

const KIND_LABELS = {
  gateway_payment: 'Payment',
  paylink_payment: 'Pay by Link',
  return_refund:   'Return Refund',
  prepaid_credit:  'Prepaid Credit',
  coupon_usage:    'Coupon Usage',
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

const fmtAmount = (amount, currency = 'AED') =>
  `${currency} ${parseFloat(amount ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ── Build display from list-row data ─────────────────────────────────────────
const buildFromRow = (row) => ({
  id:            row?.id,
  orderCode:     row?.orderCode     ?? '—',
  orderId:       row?.orderId,
  customerName:  row?.customerName  ?? '—',
  customerEmail: row?.customerEmail ?? '—',
  kind:          row?.kind          ?? '—',
  kindLabel:     row?.kindLabel     ?? KIND_LABELS[row?.kind] ?? row?.kind ?? '—',
  direction:     row?.direction     ?? '—',
  amount:        row?.amount        ?? 0,
  currency:      row?.currency      ?? 'AED',
  status:        (row?.status && row.status !== '—') ? row.status : 'Success',
  date:          row?.date          ?? '—',
  reference:     row?.reference     ?? '—',
  // detail fields (populated by API)
  runningBalance: null,
  zohoBooksRef:   null,
  coupons:        [],
  customer:       null,
  order:          null,
  });
  
  // Normalise raw API detail
  const normalise = (raw, row) => {
  if (!raw) return buildFromRow(row);
  const base = buildFromRow(row);
  return {
    ...base,
    id:            raw.id            ?? base.id,
    orderCode:     raw.order_code    ?? base.orderCode,
    orderId:       raw.order_id      ?? base.orderId,
    customerName:  raw.customer_name  ?? base.customerName,
    customerEmail: raw.customer_email ?? base.customerEmail,
    kind:          raw.kind           ?? base.kind,
    kindLabel:     KIND_LABELS[raw.kind] ?? raw.kind_label ?? base.kindLabel,
    direction:     raw.direction      ?? base.direction,
    amount:        raw.amount ?? raw.amount_aed ?? base.amount,
    currency:      raw.currency       ?? base.currency,
    status:        raw.status         ?? base.status,
    date:          fmtDateTime(raw.created_at ?? raw.date) || base.date,
    reference:     raw.reference ?? raw.gateway_ref ?? raw.payment_reference ?? base.reference,
    runningBalance: raw.running_balance ?? raw.balance_after ?? raw.balance_after_aed ?? null,
    zohoBooksRef:   raw.zoho_books_payment_id ?? raw.zoho_payment_ref ?? raw.zoho_ref ?? null,
    coupons:        raw.coupons ?? raw.coupon_codes ?? (raw.coupon ? [raw.coupon] : []),
    customer:       raw.customer ?? null,
    order:          raw.order    ?? null,
  };
};

// ── Shared components ─────────────────────────────────────────────────────────
function CardHead({ icon: Icon, title }) {
  return (
    <div className="px-4 py-2.5 bg-[#f7f9fb] border-b border-[#e6e8ea] flex items-center gap-2">
      {Icon && <Icon size={14} className="text-[#45464d] flex-shrink-0" />}
      <span className="text-[13px] font-semibold text-[#191c1e]">{title}</span>
    </div>
  );
}

function InfoRow({ label, value, mono, highlight }) {
  return (
    <div>
      <p className="text-[11px] text-[#76777d] mb-0.5">{label}</p>
      <p className={`text-[13px] font-semibold break-all ${mono ? 'font-mono' : ''} ${highlight ? highlight : 'text-[#191c1e]'}`}>
        {value || '—'}
      </p>
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex justify-center py-10">
      <div className="w-5 h-5 border-2 border-[#3980f4] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function TransactionDetails({ transaction, isOpen, avatarIndex, onClose }) {
  const [detail, setDetail]   = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !transaction) return;
    setDetail(buildFromRow(transaction));

    const id = transaction.id;
    if (!id) return;
    setLoading(true);
    getTransactionDetails(id)
      .then(raw => setDetail(normalise(raw, transaction)))
      .catch(e => console.warn('[TransactionDetails] API error:', e?.response?.status))
      .finally(() => setLoading(false));
  }, [transaction?.id, isOpen]); // eslint-disable-line

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const bgColor  = AVATAR_COLORS[(avatarIndex ?? 0) % AVATAR_COLORS.length];
  const name     = detail?.customerName ?? transaction?.customerName ?? '—';
  const status   = detail?.status       ?? transaction?.status       ?? '—';
  const styleS   = STATUS_STYLES[status?.toLowerCase()] ?? { bg: '#F2F4F6', text: '#45464D' };
  const isCredit = detail?.direction === 'credit';
  const isDebit  = detail?.direction === 'debit';

  return createPortal(
    <>
      {/* Backdrop */}
      <div onClick={onClose} className="fixed inset-0 z-[9998] bg-black/40"
        style={{ opacity: isOpen ? 1 : 0, pointerEvents: isOpen ? 'auto' : 'none', transition: 'opacity 250ms' }} />

      {/* Drawer */}
      <div className="fixed top-0 right-0 z-[9999] h-full w-[560px] max-w-full bg-white shadow-2xl flex flex-col"
        style={{ transform: isOpen ? 'translateX(0)' : 'translateX(100%)', transition: 'transform 300ms ease', fontFamily: 'Inter, sans-serif' }}>

        {/* ── Header ────────────────────────────────────────────── */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#e6e8ea] flex-shrink-0">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-bold text-white flex-shrink-0"
            style={{ backgroundColor: bgColor }}>
            {getInitials(name)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[15px] font-bold text-[#191c1e] truncate">{name}</span>
              <span style={{ backgroundColor: styleS.bg, color: styleS.text }}
                className="text-[11px] font-semibold px-2.5 py-[3px] rounded-full whitespace-nowrap capitalize">
                {status}
              </span>
            </div>
            <p className="text-[11px] text-[#76777d] font-mono mt-0.5">
              Txn #{detail?.id ?? transaction?.id} · {detail?.kindLabel ?? '—'}
            </p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#f2f4f6] text-[#76777d] flex-shrink-0">
            <IoClose size={18} />
          </button>
        </div>

        {/* ── Body ─────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#f7f9fb]">
          {loading && (
            <div className="flex items-center gap-2 text-[12px] text-[#76777d] bg-white border border-[#e6e8ea] rounded-xl px-4 py-2.5">
              <div className="w-3.5 h-3.5 border-2 border-[#3980f4] border-t-transparent rounded-full animate-spin flex-shrink-0" />
              Loading full details…
            </div>
          )}

          {/* ── Amount & Balance ────────────────────────────────── */}
          <div className="grid grid-cols-2 gap-3">
            {/* Amount */}
            <div className="bg-white border border-[#e6e8ea] rounded-xl p-4 text-center">
              <p className="text-[11px] text-[#76777d] mb-1 uppercase tracking-wider font-semibold">
                {isCredit ? 'Credit Amount' : isDebit ? 'Debit Amount' : 'Amount'}
              </p>
              <p className={`text-[22px] font-bold ${isCredit ? 'text-green-600' : isDebit ? 'text-red-600' : 'text-[#191c1e]'}`}>
                {isCredit ? '+' : isDebit ? '-' : ''}{fmtAmount(detail?.amount, detail?.currency)}
              </p>
            </div>
            {/* Running balance */}
            <div className="bg-white border border-[#e6e8ea] rounded-xl p-4 text-center">
              <p className="text-[11px] text-[#76777d] mb-1 uppercase tracking-wider font-semibold">Running Balance</p>
              <p className="text-[22px] font-bold text-[#191c1e]">
                {detail?.runningBalance != null
                  ? fmtAmount(detail.runningBalance, detail.currency)
                  : '—'}
              </p>
            </div>
          </div>

          {/* ── Transaction info ────────────────────────────────── */}
          <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
            <CardHead icon={BsReceipt} title="Transaction info" />
            <div className="p-4 grid grid-cols-2 gap-x-6 gap-y-4">
              <InfoRow label="Transaction ID"  value={String(detail?.id ?? '—')} mono />
              <InfoRow label="Type"            value={detail?.kindLabel} />
              <InfoRow label="Direction"       value={detail?.direction}
                highlight={isCredit ? 'text-green-600 capitalize' : isDebit ? 'text-red-600 capitalize' : 'text-[#191c1e] capitalize'} />
              <InfoRow label="Status"          value={detail?.status} />
              <InfoRow label="Date"            value={detail?.date} />
              <InfoRow label="Payment Ref"     value={detail?.reference} mono />
            </div>
          </div>

          {/* ── Zoho Books reference ─────────────────────────────── */}
          <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
            <CardHead icon={BsCreditCard2Front} title="Zoho Books reference" />
            <div className="p-4">
              {detail?.zohoBooksRef ? (
                <div className="flex items-center gap-2">
                  <p className="text-[13px] font-semibold font-mono text-[#3980f4]">{detail.zohoBooksRef}</p>
                  <HiOutlineExternalLink size={14} className="text-[#3980f4] flex-shrink-0" />
                </div>
              ) : (
                <p className="text-[13px] text-[#76777d]">No Zoho Books payment reference available.</p>
              )}
            </div>
          </div>

          {/* ── Linked order ─────────────────────────────────────── */}
          <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
            <CardHead icon={MdOutlineShoppingCart} title="Linked order" />
            <div className="p-4 grid grid-cols-2 gap-x-6 gap-y-4">
              <InfoRow label="Order number" value={detail?.orderCode} mono highlight="text-[#3980f4]" />
              <InfoRow label="Order total"
                value={detail?.order?.total ? fmtAmount(detail.order.total, detail.currency) : '—'} />
              <InfoRow label="Payment method" value={detail?.order?.payment_method ?? '—'} />
              <InfoRow label="Payment status" value={detail?.order?.payment_status ?? '—'} />
              <InfoRow label="Order status"   value={detail?.order?.display_status ?? detail?.order?.status ?? '—'} />
            </div>
          </div>

          {/* ── Customer details ─────────────────────────────────── */}
          <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
            <CardHead icon={BsPerson} title="Customer" />
            <div className="p-4 grid grid-cols-2 gap-x-6 gap-y-4">
              <InfoRow label="Name"  value={detail?.customerName} />
              <InfoRow label="Email" value={detail?.customerEmail} />
              <InfoRow label="Phone" value={detail?.customer?.phone ?? '—'} />
            </div>
          </div>

          {/* ── Coupon codes ─────────────────────────────────────── */}
          <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
            <CardHead icon={MdOutlineTag} title="Coupon codes applied" />
            <div className="p-4">
              {!detail?.coupons?.length ? (
                <p className="text-[13px] text-[#76777d]">No coupon codes applied to this order.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {detail.coupons.map((coupon, i) => (
                    <div key={i} className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                      <MdOutlineTag size={13} className="text-amber-600 flex-shrink-0" />
                      <span className="text-[12px] font-bold font-mono text-amber-800">
                        {typeof coupon === 'string' ? coupon : (coupon.code ?? coupon.coupon_code ?? JSON.stringify(coupon))}
                      </span>
                      {coupon.discount && (
                        <span className="text-[11px] text-amber-600 ml-1">
                          {coupon.discount_type === 'percentage' ? `${coupon.discount}%` : fmtAmount(coupon.discount, detail.currency)} off
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </>,
    document.body
  );
}
