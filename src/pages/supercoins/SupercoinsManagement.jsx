import { useState, useEffect, useCallback } from 'react';
import { IoClose, IoSearchOutline } from 'react-icons/io5';
import { MdOutlineEdit } from 'react-icons/md';
import { BsToggleOn, BsToggleOff, BsCoin } from 'react-icons/bs';
import {
  getSuperCoinsSummary,
  getSuperCoinsCustomer,
  getSuperCoinsSettings,
  updateSuperCoinsSettings,
} from '../../services/superCoinsService';

// ── Spinner ───────────────────────────────────────────────────────────────────
function Spinner() {
  return (
    <div className="flex justify-center py-12">
      <div className="w-5 h-5 border-2 border-[#2db465] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color = '#3980f4' }) {
  return (
    <div className="bg-white rounded-2xl border border-[#e6e8ea] shadow-sm p-5 flex flex-col gap-1">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d]">{label}</span>
      <p className="text-[22px] font-bold" style={{ color }}>{value}</p>
      {sub && <p className="text-[11px] text-[#9b9ea4]">{sub}</p>}
    </div>
  );
}

// ── Format helpers ────────────────────────────────────────────────────────────
const fmt = (v) => {
  if (v == null || v === '') return '—';
  const n = Number(v);
  return isNaN(n) ? String(v) : n.toLocaleString();
};

// ── Settings modal ────────────────────────────────────────────────────────────
function SettingsModal({ settings, onClose, onSaved }) {
  const [form, setForm] = useState({
    aed_per_point_earned: '',
    point_value_aed: '',
    min_points_to_redeem: '',
    coupon_points_block: '',
    coupon_credit_aed_per_block: '',
    coupon_expiry_days: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (settings) {
      setForm({
        aed_per_point_earned: String(settings.aed_per_point_earned ?? ''),
        point_value_aed: String(settings.point_value_aed ?? ''),
        min_points_to_redeem: String(settings.min_points_to_redeem ?? ''),
        coupon_points_block: String(settings.coupon_points_block ?? ''),
        coupon_credit_aed_per_block: String(settings.coupon_credit_aed_per_block ?? ''),
        coupon_expiry_days: String(settings.coupon_expiry_days ?? ''),
      });
    }
  }, [settings]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSave = async () => {
    setSaving(true); setError(null);
    try {
      const payload = {
        aed_per_point_earned: parseInt(form.aed_per_point_earned, 10) || 0,
        point_value_aed: parseFloat(form.point_value_aed) || 0,
        min_points_to_redeem: parseInt(form.min_points_to_redeem, 10) || 0,
        coupon_points_block: parseInt(form.coupon_points_block, 10) || 0,
        coupon_credit_aed_per_block: parseFloat(form.coupon_credit_aed_per_block) || 0,
        coupon_expiry_days: parseInt(form.coupon_expiry_days, 10) || 0,
      };
      const saved = await updateSuperCoinsSettings(payload);
      onSaved(saved);
      onClose();
    } catch (e) {
      setError(e?.response?.data?.detail ?? e?.response?.data?.message ?? 'Save failed.');
    } finally { setSaving(false); }
  };

  const fields = [
    { key: 'aed_per_point_earned', label: 'AED per Point Earned', hint: 'AED spent to earn 1 Super Coin', type: 'number' },
    { key: 'point_value_aed', label: 'Point Value (AED)', hint: 'AED value of 1 Super Coin', type: 'number', step: '0.01' },
    { key: 'min_points_to_redeem', label: 'Min Points to Redeem', hint: 'Minimum coins to redeem', type: 'number' },
    { key: 'coupon_points_block', label: 'Coupon Points Block', hint: 'Points per coupon block', type: 'number' },
    { key: 'coupon_credit_aed_per_block', label: 'Credit per Block (AED)', hint: 'AED credit per coupon block', type: 'number', step: '0.01' },
    { key: 'coupon_expiry_days', label: 'Coupon Expiry (Days)', hint: 'Days until coupon expires', type: 'number' },
  ];

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden" style={{ fontFamily: 'Inter, sans-serif' }}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#e6e8ea] flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-[#191c1e]">Super Coins Settings</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#f2f4f6] text-[#76777d]">
            <IoClose size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-[12px] text-red-700 font-medium">{error}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.map(f => (
              <div key={f.key}>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">{f.label}</label>
                <input type={f.type} min="0" step={f.step} value={form[f.key]} onChange={e => set(f.key, e.target.value)}
                  className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#2db465]" />
                <p className="text-[10px] text-[#9b9ea4] mt-0.5">{f.hint}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#e6e8ea] flex justify-end gap-2">
          <button onClick={onClose}
            className="px-4 py-2 text-[13px] font-semibold text-[#45464d] border border-[#c6c6cd] rounded-lg hover:bg-[#f2f4f6]">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            className="px-5 py-2 text-[13px] font-bold bg-[#2db465] text-white rounded-lg hover:bg-[#1a4d2e] disabled:opacity-50 transition-colors">
            {saving ? 'Saving…' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function SupercoinsManagement() {
  const [summary, setSummary] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showSettings, setShowSettings] = useState(false);

  // ── Customer lookup state ─────────────────────────────────────────────────
  const [custIdInput, setCustIdInput] = useState('');
  const [custData, setCustData] = useState(null);
  const [custLoading, setCustLoading] = useState(false);
  const [custError, setCustError] = useState(null);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    try {
      setLoading(true); setError(null);
      const [summaryRes, settingsRes] = await Promise.allSettled([
        getSuperCoinsSummary(),
        getSuperCoinsSettings(),
      ]);
      if (summaryRes.status === 'fulfilled') setSummary(summaryRes.value);
      if (settingsRes.status === 'fulfilled') setSettings(settingsRes.value);
      if (settingsRes.status === 'rejected' && summaryRes.status === 'fulfilled' && summaryRes.value?.settings) {
        setSettings(summaryRes.value.settings);
      }
      if (summaryRes.status === 'rejected' && settingsRes.status === 'rejected') {
        setError('Unable to load Super Coins data.');
      }
    } catch {
      setError('Unable to load Super Coins data.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Customer lookup ───────────────────────────────────────────────────────
  const handleCustomerLookup = async (e) => {
    e?.preventDefault();
    const id = custIdInput.trim();
    if (!id) return;
    setCustLoading(true); setCustError(null); setCustData(null);
    try {
      const data = await getSuperCoinsCustomer(id);
      setCustData(data);
    } catch (err) {
      setCustError(err?.response?.data?.detail ?? err?.response?.data?.message ?? 'Customer not found.');
    } finally { setCustLoading(false); }
  };

  const handleSettingsSaved = (saved) => {
    setSettings(prev => ({ ...prev, ...saved }));
    load();
  };

  const topHolders = summary?.top_holders ?? [];
  const custHistory = custData?.history ?? [];

  return (
    <div className="p-4 sm:p-6 h-full overflow-hidden flex flex-col font-['Inter'] bg-[#f2f4f6] text-[#191c1e] antialiased gap-4">

      {/* Page header */}
      <div className="flex items-center justify-end flex-shrink-0">
        <button onClick={() => setShowSettings(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#2db465] text-white text-[13px] font-bold rounded-xl hover:bg-[#1a4d2e] transition-colors">
          <MdOutlineEdit size={16} /> Settings
        </button>
      </div>

      {loading ? <Spinner /> : error ? (
        <div className="flex flex-col items-center py-10">
          <p className="text-[13px] text-red-500 mb-2">{error}</p>
          <button onClick={load} className="text-[12px] text-[#2db465] underline">Retry</button>
        </div>
      ) : (
        <div className="flex flex-col gap-4 overflow-y-auto flex-1 min-h-0 [scrollbar-width:thin] [scrollbar-color:#c6c6cd_transparent]">

          {/* ── Summary stats row ──────────────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 flex-shrink-0">
            <StatCard
              label="Coins in Circulation"
              value={fmt(summary?.total_super_coins_outstanding)}
              sub={`Worth AED ${fmt(summary?.total_outstanding_value_aed)}`}
              color="#2db465"
            />
            <StatCard
              label="Earned This Month"
              value={fmt(summary?.period_points_earned)}
              sub="Coins earned this month"
              color="#22c55e"
            />
            <StatCard
              label="Redeemed This Month"
              value={fmt(summary?.period_points_spent)}
              sub="Coins redeemed this month"
              color="#f59e0b"
            />
            <StatCard
              label="Coupons Issued"
              value={fmt((summary?.active_coupons ?? 0) + (summary?.used_coupons ?? 0))}
              sub={`${fmt(summary?.active_coupons)} active · ${fmt(summary?.used_coupons)} used`}
              color="#8b5cf6"
            />
          </div>

          {/* ── Top Holders table ──────────────────────────────────────── */}
          <div className="bg-white rounded-2xl border border-[#e6e8ea] shadow-sm overflow-hidden flex-shrink-0">
            <div className="px-5 py-3 bg-[#eaf7ef] border-b border-[#e6e8ea]">
              <span className="text-[13px] font-bold text-[#191c1e]">
                Top Holders <span className="text-[#76777d] font-normal">({topHolders.length})</span>
              </span>
            </div>

            {topHolders.length === 0 ? (
              <p className="text-center py-8 text-[13px] text-[#76777d]">No holders found.</p>
            ) : (
              <div className="overflow-x-auto [scrollbar-width:thin] [scrollbar-color:#c6c6cd_transparent]">
                <div className="min-w-[600px]">
                  <table className="w-full text-left">
                    <thead className="bg-[#f2f4f6]">
                      <tr>
                        {['#', 'Customer', 'Email', 'Balance', 'Value (AED)'].map(h => (
                          <th key={h} className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#76777d]">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e6e8ea]">
                      {topHolders.map((h, i) => (
                        <tr key={h.customer_id} className="hover:bg-[#f2fbf6] transition-colors">
                          <td className="px-5 py-3 text-[13px] text-[#76777d]">{i + 1}</td>
                          <td className="px-5 py-3">
                            <p className="text-[13px] font-semibold text-[#191c1e]">{h.customer_name}</p>
                            <p className="text-[11px] text-[#9b9ea4]">ID: {h.customer_id}</p>
                          </td>
                          <td className="px-5 py-3 text-[13px] text-[#45464d]">{h.customer_email}</td>
                          <td className="px-5 py-3">
                            <span className="text-[13px] font-bold text-[#191c1e] flex items-center gap-1">
                              <BsCoin size={12} className="text-[#f59e0b]" />
                              {fmt(h.super_coins_balance)}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-[13px] font-semibold text-[#22c55e]">
                            AED {fmt(h.balance_value_aed)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* ── Customer-Level Super Coins View ────────────────────────── */}
          <div className="bg-white rounded-2xl border border-[#e6e8ea] shadow-sm overflow-hidden flex-shrink-0">
            <div className="px-5 py-3 bg-[#eaf7ef] border-b border-[#e6e8ea] flex items-center justify-between">
              <span className="text-[13px] font-bold text-[#191c1e]">Customer Super Coins Lookup</span>
            </div>

            <div className="p-5">
              {/* Search bar */}
              <form onSubmit={handleCustomerLookup} className="flex flex-col sm:flex-row items-start sm:items-center gap-2 mb-4">
                <div className="relative w-full sm:flex-1 sm:max-w-xs">
                  <IoSearchOutline size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9b9ea4]" />
                  <input
                    type="text"
                    value={custIdInput}
                    onChange={e => setCustIdInput(e.target.value)}
                    placeholder="Enter Customer ID"
                    className="w-full border border-[#c6c6cd] rounded-lg pl-9 pr-3 py-2 text-[13px] outline-none focus:border-[#2db465]"
                  />
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button type="submit" disabled={custLoading || !custIdInput.trim()}
                    className="w-full sm:w-auto px-4 py-2 text-[13px] font-bold bg-[#2db465] text-white rounded-lg hover:bg-[#1a4d2e] disabled:opacity-50 transition-colors">
                    {custLoading ? 'Searching…' : 'Look Up'}
                  </button>
                  {custData && (
                    <button type="button" onClick={() => { setCustData(null); setCustIdInput(''); setCustError(null); }}
                      className="w-full sm:w-auto px-3 py-2 text-[13px] font-semibold text-[#45464d] border border-[#c6c6cd] rounded-lg hover:bg-[#f2f4f6]">
                      Clear
                    </button>
                  )}
                </div>
              </form>

              {custError && (
                <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-[12px] text-red-700 font-medium mb-4">{custError}</div>
              )}

              {custLoading && <Spinner />}

              {custData && (
                <div className="space-y-4">
                  {/* Customer info + balance */}
                  <div className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-4 bg-[#f7f9fb] rounded-xl px-5 py-4 border border-[#e6e8ea]">
                    <div className="w-full sm:flex-1 sm:w-auto sm:min-w-[140px]">
                      <p className="text-[15px] font-bold text-[#191c1e]">{custData.customer_name}</p>
                      <p className="text-[12px] text-[#76777d]">{custData.customer_email}</p>
                      <p className="text-[11px] text-[#9b9ea4]">ID: {custData.customer_id}</p>
                    </div>
                    <div className="w-full sm:w-auto sm:text-center sm:px-5 border-t sm:border-t-0 sm:border-l border-[#e6e8ea] pt-3 sm:pt-0 mt-3 sm:mt-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#76777d] mb-0.5">Balance</p>
                      <p className="text-[20px] font-bold text-[#2db465] flex items-center gap-1.5">
                        <BsCoin size={16} className="text-[#f59e0b]" />
                        {fmt(custData.super_coins_balance)}
                      </p>
                    </div>
                    <div className="w-full sm:w-auto sm:text-center sm:px-5 border-t sm:border-t-0 sm:border-l border-[#e6e8ea] pt-3 sm:pt-0 mt-1 sm:mt-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#76777d] mb-0.5">Value</p>
                      <p className="text-[20px] font-bold text-[#22c55e]">AED {fmt(custData.balance_value_aed)}</p>
                    </div>
                    {custData.credit_balance_aed != null && parseFloat(custData.credit_balance_aed) > 0 && (
                      <div className="w-full sm:w-auto sm:text-center sm:px-5 border-t sm:border-t-0 sm:border-l border-[#e6e8ea] pt-3 sm:pt-0 mt-1 sm:mt-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#76777d] mb-0.5">Credit Balance</p>
                        <p className="text-[20px] font-bold text-[#8b5cf6]">AED {fmt(custData.credit_balance_aed)}</p>
                      </div>
                    )}
                  </div>

                  {/* Transaction history */}
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-2">Transaction History</p>
                    {custHistory.length === 0 ? (
                      <p className="text-center py-6 text-[13px] text-[#76777d] bg-[#f7f9fb] rounded-lg border border-[#e6e8ea]">No transaction history found for this customer.</p>
                    ) : (
                      <div className="overflow-x-auto border border-[#e6e8ea] rounded-xl [scrollbar-width:thin] [scrollbar-color:#c6c6cd_transparent]">
                        <div className="min-w-[600px]">
                          <table className="w-full text-left">
                            <thead className="bg-[#f2f4f6]">
                              <tr>
                                {['Date', 'Type', 'Order', 'Amount (AED)', 'Coins', 'Description'].map(h => (
                                  <th key={h} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#76777d]">{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#e6e8ea]">
                              {custHistory.map((tx, i) => {
                                const isEarn = (tx.type ?? tx.transaction_type ?? '').toLowerCase().includes('earn');
                                return (
                                  <tr key={tx.id ?? i} className="hover:bg-[#f2fbf6] transition-colors">
                                    <td className="px-4 py-2.5 text-[12px] text-[#45464d] whitespace-nowrap">
                                      {tx.created_at ? new Date(tx.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                                    </td>
                                    <td className="px-4 py-2.5">
                                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${isEarn ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                                        }`}>
                                        {isEarn ? 'Earned' : 'Redeemed'}
                                      </span>
                                    </td>
                                    <td className="px-4 py-2.5 text-[12px] font-semibold text-[#191c1e]">
                                      {tx.order_number ?? tx.order_id ?? '—'}
                                    </td>
                                    <td className="px-4 py-2.5 text-[12px] text-[#45464d]">
                                      {tx.order_amount != null ? `AED ${fmt(tx.order_amount)}` : '—'}
                                    </td>
                                    <td className="px-4 py-2.5">
                                      <span className={`text-[13px] font-bold flex items-center gap-1 ${isEarn ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                                        {isEarn ? '+' : '−'}{fmt(tx.coins ?? tx.points ?? tx.amount)}
                                      </span>
                                    </td>
                                    <td className="px-4 py-2.5 text-[12px] text-[#76777d]">
                                      {tx.description ?? tx.note ?? '—'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── Programme Settings (Admin Only) ────────────────────────── */}
          <div className="bg-white rounded-2xl border border-[#e6e8ea] shadow-sm overflow-hidden flex-shrink-0">
            <div className="px-5 py-3 bg-[#eaf7ef] border-b border-[#e6e8ea] flex items-center justify-between">
              <span className="text-[13px] font-bold text-[#191c1e]">Programme Settings</span>
              <button onClick={() => setShowSettings(true)}
                className="text-[12px] text-[#2db465] font-semibold hover:underline">
                Edit
              </button>
            </div>

            {settings ? (
              <div className="p-5">
                {/* Key programme settings — 4 highlighted items */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
                  <div className="bg-[#f7f9fb] rounded-xl px-4 py-3 border border-[#e6e8ea]">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#76777d] mb-0.5">Earning Rate</p>
                    <p className="text-[18px] font-bold text-[#191c1e]">{fmt(settings.aed_per_point_earned)} <span className="text-[12px] font-normal text-[#76777d]">AED / coin</span></p>
                    <p className="text-[10px] text-[#9b9ea4] mt-0.5">AED a customer must spend to earn 1 coin</p>
                  </div>
                  <div className="bg-[#f7f9fb] rounded-xl px-4 py-3 border border-[#e6e8ea]">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#76777d] mb-0.5">Redemption Value</p>
                    <p className="text-[18px] font-bold text-[#22c55e]">AED {fmt(settings.point_value_aed)} <span className="text-[12px] font-normal text-[#76777d]">/ coin</span></p>
                    <p className="text-[10px] text-[#9b9ea4] mt-0.5">AED value of 1 Super Coin at redemption</p>
                  </div>
                  <div className="bg-[#f7f9fb] rounded-xl px-4 py-3 border border-[#e6e8ea]">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#76777d] mb-0.5">Min Coins to Redeem</p>
                    <p className="text-[18px] font-bold text-[#f59e0b]">{fmt(settings.min_points_to_redeem)}</p>
                    <p className="text-[10px] text-[#9b9ea4] mt-0.5">Minimum coins required before redemption</p>
                  </div>
                  <div className="bg-[#f7f9fb] rounded-xl px-4 py-3 border border-[#e6e8ea]">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#76777d] mb-0.5">Coupon Expiry</p>
                    <p className="text-[18px] font-bold text-[#8b5cf6]">{fmt(settings.coupon_expiry_days)} <span className="text-[12px] font-normal text-[#76777d]">days</span></p>
                    <p className="text-[10px] text-[#9b9ea4] mt-0.5">Days from issue date until coupon expires</p>
                  </div>
                </div>

                {/* Rules */}
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d]">Programme Rules</p>
                  {[
                    settings.earn_rule,
                    settings.redeem_rule,
                    settings.min_redeem_rule,
                    settings.coupon_rule,
                    settings.coupon_expiry_rule,
                  ].filter(Boolean).map((rule, i) => (
                    <div key={i} className="flex items-start gap-2 bg-[#f7f9fb] rounded-lg px-3 py-2 border border-[#e6e8ea]">
                      <BsCoin size={12} className="text-[#f59e0b] mt-0.5 flex-shrink-0" />
                      <p className="text-[12px] text-[#45464d]">{rule}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-center py-8 text-[13px] text-[#76777d]">No settings data available.</p>
            )}
          </div>
        </div>
      )}

      {/* Settings modal */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onClose={() => setShowSettings(false)}
          onSaved={handleSettingsSaved}
        />
      )}
    </div>
  );
}
