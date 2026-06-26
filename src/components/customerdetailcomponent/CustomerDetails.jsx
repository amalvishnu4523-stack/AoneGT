import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { IoClose } from 'react-icons/io5';
import { BsPerson, BsGeoAlt, BsHeadset } from 'react-icons/bs';
import { MdOutlineShoppingCart, MdOutlineKeyboardReturn } from 'react-icons/md';
import { PiCoinVerticalLight } from 'react-icons/pi';
import {
  getCustomerDetails,
  getCustomerOrders,
  getCustomerSuperCoins,
  updateCustomerStatus,
} from '../../services/customerService';

// ── helpers ───────────────────────────────────────────────────────────────────
const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

const COLORS = ['#3B82F6','#8B5CF6','#EF4444','#10B981','#F59E0B','#EC4899','#06B6D4'];

const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-US', { month:'short', day:'2-digit', year:'numeric' });
};

// status badge colours
const ORDER_S  = { Pending:{bg:'#fff7ed',c:'#9a3412'}, Delivered:{bg:'#f0fdf4',c:'#166534'}, Cancelled:{bg:'#fef2f2',c:'#991b1b'}, Returned:{bg:'#f1f5f9',c:'#475569'} };
const RETURN_S = { pending:{bg:'#fff7ed',c:'#9a3412'}, approved:{bg:'#f0fdf4',c:'#166534'}, rejected:{bg:'#fef2f2',c:'#991b1b'} };

function Pill({ label, bg, c }) {
  return <span style={{ backgroundColor: bg, color: c }} className="text-[11px] font-semibold px-2.5 py-[3px] rounded-full whitespace-nowrap">{label}</span>;
}

function CardHead({ icon: Icon, title, right }) {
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

// ── normalise API detail response ─────────────────────────────────────────────
function normalise(raw, row) {
  const r = raw ?? {};
  const name = r.name ?? (`${r.first_name??''} ${r.last_name??''}`).trim() || row?.name || '—';
  return {
    id:           r.customer_id ?? row?.id,
    name,
    email:        r.email  ?? row?.email  ?? '—',
    phone:        r.phone  ?? row?.phone  ?? '—',
    isActive:     r.is_active ?? row?.active ?? true,
    status:       r.status ?? (row?.active ? 'active' : 'inactive'),
    superCoins:   r.super_coins_balance ?? 0,
    creditBalance:r.credit_balance_aed  ?? '0.00',
    totalSpent:   r.total_spent ?? '0.00',
    ordersCount:  r.orders_count ?? 0,
    currency:     'AED',
    registeredOn: fmtDate(r.created_at),
    addresses: (r.delivery_addresses ?? []).map(a => ({
      id:       a.address_id,
      label:    a.full_name ?? '—',
      line:     [a.address, a.city, a.state].filter(Boolean).join(', '),
      phone:    a.phone_number ?? '—',
      type:     a.address_type ?? 'home',
      isDefault:a.is_default ?? false,
    })),
    orders: (r.orders ?? []).map(o => ({
      id:     o.order_code ?? String(o.order_id),
      date:   fmtDate(o.created_at),
      amount: o.total ? `${o.currency ?? 'AED'} ${parseFloat(o.total).toLocaleString()}` : '—',
      status: o.display_status ?? o.status ?? '—',
      items:  o.items_count ?? 0,
    })),
    returns: (r.return_requests ?? []).map(rt => ({
      id:     rt.return_id ?? rt.id,
      order:  rt.order_code ?? '—',
      reason: rt.return_reason_label ?? rt.return_reason ?? '—',
      status: rt.status ?? 'pending',
      date:   fmtDate(rt.created_at),
    })),
  };
}

// ── component ─────────────────────────────────────────────────────────────────
export default function CustomerDetails({ customer, isOpen, avatarIndex, onClose, onToggleStatus }) {
  const [tab, setTab]         = useState('profile');
  const [detail, setDetail]   = useState(null);
  const [orders, setOrders]   = useState([]);
  const [coins, setCoins]     = useState(null);
  const [loading, setLoading] = useState(false);
  const [toggling, setToggling] = useState(false);

  // fetch when drawer opens
  useEffect(() => {
    if (!isOpen || !customer) return;
    setTab('profile');
    setDetail(null);
    setOrders([]);
    setCoins(null);

    const id = customer.id;
    setLoading(true);

    Promise.all([
      getCustomerDetails(id).catch(() => null),
      getCustomerOrders(id).catch(() => null),
      getCustomerSuperCoins(id).catch(() => null),
    ]).then(([rawDetail, rawOrders, rawCoins]) => {
      setDetail(normalise(rawDetail, customer));

      // orders from separate endpoint
      const oList = rawOrders?.results ?? rawOrders ?? [];
      if (Array.isArray(oList) && oList.length > 0) {
        setOrders(oList.map(o => ({
          id:     o.order_code ?? String(o.order_id),
          date:   fmtDate(o.created_at),
          amount: o.total ? `${o.currency ?? 'AED'} ${parseFloat(o.total).toLocaleString()}` : '—',
          status: o.display_status ?? o.status ?? '—',
          items:  o.items_count ?? 0,
        })));
      }

      // super coins
      if (rawCoins) {
        setCoins({
          balance: rawCoins.balance ?? rawCoins.super_coins_balance ?? rawCoins.total ?? 0,
          history: rawCoins.transactions ?? rawCoins.history ?? [],
        });
      }
    }).finally(() => setLoading(false));
  }, [customer?.id, isOpen]); // eslint-disable-line

  // scroll lock
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const handleToggle = async () => {
    if (!detail || toggling) return;
    const newStatus = detail.isActive ? 'inactive' : 'active';
    setToggling(true);
    try {
      await updateCustomerStatus(detail.id, { status: newStatus });
      setDetail(prev => prev ? { ...prev, isActive: !prev.isActive, status: newStatus } : prev);
      onToggleStatus?.(customer.id);
    } catch (e) {
      alert(e?.response?.data?.detail ?? e?.response?.data?.message ?? 'Failed to update status');
    } finally {
      setToggling(false);
    }
  };

  // derived
  const bgColor   = COLORS[(avatarIndex ?? 0) % COLORS.length];
  const name      = detail?.name      ?? customer?.name ?? '—';
  const isActive  = detail?.isActive  ?? customer?.active ?? true;
  const displayId = detail?.id        ?? customer?.id ?? '—';
  const displayOrders = orders.length > 0 ? orders : (detail?.orders ?? []);

  const TABS = [
    { key:'profile', label:'Profile'       },
    { key:'orders',  label:'Orders'        },
    { key:'loyalty', label:'Loyalty Points'},
    { key:'support', label:'Support' },
  ];

  return createPortal(
    <>
      {/* Backdrop */}
      <div onClick={onClose} className="fixed inset-0 z-[9998] bg-black/40"
        style={{ opacity: isOpen ? 1 : 0, pointerEvents: isOpen ? 'auto' : 'none', transition: 'opacity 250ms' }} />

      {/* Drawer */}
      <div className="fixed top-0 right-0 z-[9999] h-full w-[600px] max-w-full bg-white shadow-2xl flex flex-col"
        style={{ transform: isOpen ? 'translateX(0)' : 'translateX(100%)', transition: 'transform 300ms ease', fontFamily: 'Inter, sans-serif' }}>

        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#e6e8ea] flex-shrink-0">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-bold text-white flex-shrink-0"
            style={{ backgroundColor: bgColor }}>
            {initials(name)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[15px] font-bold text-[#191c1e] truncate">{name}</span>
              <Pill label={isActive ? 'Active' : 'Inactive'} bg={isActive ? '#f0fdf4' : '#fef2f2'} c={isActive ? '#166534' : '#991b1b'} />
            </div>
            <p className="text-[11px] text-[#76777d] font-mono mt-0.5">#{displayId}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#f2f4f6] text-[#76777d] flex-shrink-0">
            <IoClose size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#e6e8ea] px-4 flex-shrink-0 overflow-x-auto [scrollbar-width:none]">
          {TABS.map(({ key, label, badge }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`px-4 py-3 text-[13px] font-medium border-b-2 whitespace-nowrap transition-colors ${tab === key ? 'border-[#3980f4] text-[#3980f4]' : 'border-transparent text-[#76777d] hover:text-[#191c1e]'}`}>
              {label}
              {badge && <span className="ml-1.5 text-[10px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">{badge}</span>}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#f7f9fb]">
          {loading ? <Spinner /> : (
            <>
              {/* ── PROFILE ── */}
              {tab === 'profile' && detail && (
                <>
                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label:'Total orders',   val: detail.ordersCount || displayOrders.length },
                      { label:'Loyalty points', val: (coins?.balance ?? detail.superCoins).toLocaleString() },
                      { label:'Returns',        val: detail.returns.length },
                    ].map(({ label, val }) => (
                      <div key={label} className="bg-white border border-[#e6e8ea] rounded-xl p-3 text-center">
                        <p className="text-[11px] text-[#76777d] mb-1">{label}</p>
                        <p className="text-[22px] font-bold text-[#191c1e]">{val}</p>
                      </div>
                    ))}
                  </div>

                  {/* Contact info */}
                  <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
                    <CardHead icon={BsPerson} title="Contact info" />
                    <div className="p-4 grid grid-cols-2 gap-x-6 gap-y-4">
                      {[
                        { l:'Full name',   v: detail.name },
                        { l:'Phone',       v: detail.phone },
                        { l:'Email',       v: detail.email },
                        { l:'Customer ID', v: String(detail.id), mono: true },
                        { l:'Registered',  v: detail.registeredOn },
                        { l:'Total spent', v: `${detail.currency} ${parseFloat(detail.totalSpent).toLocaleString()}` },
                      ].map(({ l, v, mono }) => (
                        <div key={l}>
                          <p className="text-[11px] text-[#76777d] mb-0.5">{l}</p>
                          <p className={`text-[13px] font-semibold text-[#191c1e] break-all ${mono ? 'font-mono' : ''}`}>{v || '—'}</p>
                        </div>
                      ))}
                    </div>
                    {/* Account status */}
                    <div className="px-4 py-3 border-t border-[#e6e8ea] bg-[#fafafa] flex items-center justify-between">
                      <div>
                        <p className="text-[11px] text-[#76777d] mb-1">Account status</p>
                        <Pill label={isActive ? 'Active' : 'Inactive'} bg={isActive ? '#f0fdf4' : '#fef2f2'} c={isActive ? '#166534' : '#991b1b'} />
                      </div>
                      <button onClick={handleToggle} disabled={toggling}
                        className={`text-[12px] font-semibold px-3 py-1.5 rounded-lg border transition-colors disabled:opacity-50 ${isActive ? 'border-red-200 text-red-600 hover:bg-red-50' : 'border-green-200 text-green-700 hover:bg-green-50'}`}>
                        {toggling ? 'Updating…' : isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>

                  {/* Addresses */}
                  <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
                    <CardHead icon={BsGeoAlt} title="Saved addresses" right={`${detail.addresses.length} saved`} />
                    <div className="p-4">
                      {detail.addresses.length === 0
                        ? <p className="text-[13px] text-[#76777d]">No addresses saved.</p>
                        : <div className="space-y-3">
                            {detail.addresses.map((a, i) => (
                              <div key={a.id ?? i} className={`flex items-start gap-3 p-3 rounded-lg border ${a.isDefault ? 'border-[#3980f4]/30 bg-[#eff6ff]' : 'border-[#e6e8ea]'}`}>
                                <span className="text-lg flex-shrink-0">{a.type === 'home' ? '🏠' : '🏢'}</span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 mb-0.5">
                                    <p className="text-[13px] font-semibold text-[#191c1e]">{a.label}</p>
                                   
                                  </div>
                                  <p className="text-[12px] text-[#45464d]">{a.line || '—'}</p>
                                  <p className="text-[11px] text-[#76777d] mt-0.5">{a.phone}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                      }
                    </div>
                  </div>

                  {/* Returns */}
                  <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
                    <CardHead icon={MdOutlineKeyboardReturn} title="Return requests" right={`${detail.returns.length} total`} />
                    <div className="p-4">
                      {detail.returns.length === 0
                        ? <p className="text-[13px] text-[#76777d]">No return requests.</p>
                        : <div className="divide-y divide-[#e6e8ea]">
                            {detail.returns.map((r, i) => {
                              const s = RETURN_S[r.status?.toLowerCase()] ?? { bg:'#f2f4f6', c:'#45464d' };
                              return (
                                <div key={r.id ?? i} className="flex items-center justify-between py-3 gap-3">
                                  <div className="min-w-0">
                                    <p className="text-[13px] font-semibold font-mono">#{r.id}</p>
                                    <p className="text-[11px] text-[#76777d] truncate">Order {r.order} · {r.date} · {r.reason}</p>
                                  </div>
                                  <Pill label={r.status} bg={s.bg} c={s.c} />
                                </div>
                              );
                            })}
                          </div>
                      }
                    </div>
                  </div>
                </>
              )}

              {/* ── ORDERS ── */}
              {tab === 'orders' && (
                <div className="bg-white border border-[#e6e8ea] rounded-xl overflow-hidden">
                  <CardHead icon={MdOutlineShoppingCart} title="Full order history" right={`${displayOrders.length} orders`} />
                  {displayOrders.length === 0
                    ? <p className="p-6 text-center text-[13px] text-[#76777d]">No orders placed yet.</p>
                    : <table className="w-full text-left">
                        <thead className="bg-[#f2f4f6]">
                          <tr>{['Order ID','Date','Amount','Items','Status'].map(h => (
                            <th key={h} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[#76777d]">{h}</th>
                          ))}</tr>
                        </thead>
                        <tbody className="divide-y divide-[#e6e8ea]">
                          {displayOrders.map((o, i) => {
                            const s = ORDER_S[o.status] ?? { bg:'#f2f4f6', c:'#45464d' };
                            return (
                              <tr key={o.id ?? i} className="hover:bg-[#f7f9fb]">
                                <td className="px-4 py-3 text-[12px] font-mono font-semibold text-[#3980f4]">{o.id}</td>
                                <td className="px-4 py-3 text-[12px] text-[#76777d]">{o.date}</td>
                                <td className="px-4 py-3 text-[12px] font-semibold">{o.amount}</td>
                                <td className="px-4 py-3 text-[12px] text-[#76777d]">{o.items}</td>
                                <td className="px-4 py-3"><Pill label={o.status} bg={s.bg} c={s.c} /></td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                  }
                </div>
              )}

              {/* ── LOYALTY ── */}
              {tab === 'loyalty' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                        <PiCoinVerticalLight size={22} className="text-amber-600" />
                      </div>
                      <div>
                        <p className="text-[11px] text-amber-700 mb-0.5">Super coins balance</p>
                        <p className="text-[22px] font-bold text-[#191c1e]">{(coins?.balance ?? detail?.superCoins ?? 0).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 text-xl">💳</div>
                      <div>
                        <p className="text-[11px] text-blue-700 mb-0.5">Credit balance</p>
                        <p className="text-[20px] font-bold text-[#191c1e]">AED {parseFloat(detail?.creditBalance ?? '0').toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                  {/* <div className="bg-white border border-[#e6e8ea] rounded-xl p-6 text-center">
                    <PiCoinVerticalLight size={28} className="text-[#c6c6cd] mx-auto mb-2" />
                    <p className="text-[13px] font-semibold text-[#76777d]">Transaction history</p>
                    <p className="text-[12px] text-[#9b9ea4] mt-1">Transaction history endpoint not yet available.</p>
                  </div> */}
                </>
              )}

              {/* ── SUPPORT ── */}
              {tab === 'support' && (
                <>
                  {/* <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                    <span className="text-amber-500 text-base mt-0.5">⚠</span>
                    <div>
                      <p className="text-[13px] font-semibold text-amber-800">Clarification pending from client</p>
                      <p className="text-[12px] text-amber-700 mt-0.5">Support ticket and chat history integration is awaiting client sign-off.</p>
                    </div>
                  </div> */}
                  <div className="bg-white border border-[#e6e8ea] rounded-xl p-8 flex flex-col items-center text-center">
                    <BsHeadset size={30} className="text-[#c6c6cd] mb-3" />
                    <p className="text-[14px] font-semibold text-[#76777d]">Support tickets &amp; chat history</p>
                    <p className="text-[12px] text-[#9b9ea4] mt-1">Will be available once the client provides API specifications.</p>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </>,
    document.body
  );
}
