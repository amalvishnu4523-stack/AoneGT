import { useState, useEffect, useCallback } from 'react';
import { IoClose } from 'react-icons/io5';
import { MdOutlineAdd, MdOutlineEdit, MdOutlineDelete } from 'react-icons/md';
import { BsToggleOn, BsToggleOff } from 'react-icons/bs';
import {
  getDeliveryZones,
  createDeliveryZone,
  updateDeliveryZone,
  deleteDeliveryZone,
  toggleDeliveryZone,
} from '../../services/deliveryZoneService';

// ── Default zone data (pre-populated per business rules) ─────────────────────
const DEFAULT_ZONES = [
  {
    id: null, name: 'Dubai',
    areas: ['Dubai'],
    free_threshold: 200, delivery_fee: 10, cod_surcharge: 10,
    estimated_time: 'Same Day', is_active: true,
  },
  {
    id: null, name: 'Sharjah & Ajman',
    areas: ['Sharjah', 'Ajman'],
    free_threshold: 200, delivery_fee: 20, cod_surcharge: 10,
    estimated_time: '1-2 Days', is_active: true,
  },
  {
    id: null, name: 'Abu Dhabi',
    areas: ['Abu Dhabi'],
    free_threshold: 200, delivery_fee: 20, cod_surcharge: 10,
    estimated_time: '1-2 Days', is_active: true,
  },
  {
    id: null, name: 'Northern Emirates',
    areas: ['RAK', 'Fujairah', 'UAQ', 'Al Ain'],
    free_threshold: 300, delivery_fee: 30, cod_surcharge: 10,
    estimated_time: '2-3 Days', is_active: true,
  },
];

// ── Map raw API zone ──────────────────────────────────────────────────────────
const mapZone = (raw) => ({
  id: raw.zone_id ?? raw.id,
  name: raw.name ?? '—',
  areas: raw.cities ?? raw.areas ?? [],
  free_threshold: parseFloat(raw.free_delivery_threshold_aed ?? raw.free_threshold ?? 0),
  delivery_fee: parseFloat(raw.delivery_fee_aed ?? raw.delivery_fee ?? 0),
  cod_surcharge: parseFloat(raw.cod_surcharge_aed ?? raw.cod_surcharge ?? 0),
  estimated_time: raw.estimated_delivery_label ?? raw.estimated_time ?? '',
  is_active: raw.is_active ?? true,
});

// ── Shared components ─────────────────────────────────────────────────────────
function Spinner() {
  return (
    <div className="flex justify-center py-12">
      <div className="w-5 h-5 border-2 border-[#2db465] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

const EMPTY_FORM = {
  name: '', areas: '', free_threshold: '', delivery_fee: '',
  cod_surcharge: '10', estimated_time: '', is_active: true,
};

// ── Zone form modal ───────────────────────────────────────────────────────────
function ZoneModal({ zone, onClose, onSaved }) {
  const isEdit = !!zone?.id;
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (zone) {
      setForm({
        name: zone.name ?? '',
        areas: Array.isArray(zone.areas) ? zone.areas.join(', ') : (zone.areas ?? ''),
        free_threshold: String(zone.free_threshold ?? ''),
        delivery_fee: String(zone.delivery_fee ?? ''),
        cod_surcharge: String(zone.cod_surcharge ?? '10'),
        estimated_time: zone.estimated_time ?? '',
        is_active: zone.is_active ?? true,
      });
    }
  }, [zone]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSave = async () => {
    if (!form.name.trim()) { setError('Zone name is required.'); return; }
    if (!form.delivery_fee) { setError('Delivery fee is required.'); return; }
    setSaving(true); setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        cities: form.areas.split(',').map(s => s.trim()).filter(Boolean),
        free_delivery_threshold_aed: parseFloat(form.free_threshold) || 0,
        delivery_fee_aed: parseFloat(form.delivery_fee) || 0,
        cod_surcharge_aed: parseFloat(form.cod_surcharge) || 0,
        estimated_delivery_label: form.estimated_time.trim(),
        is_active: form.is_active,
      };
      const saved = isEdit
        ? await updateDeliveryZone(zone.id, payload)
        : await createDeliveryZone(payload);
      onSaved(mapZone(saved?.zone ?? saved), isEdit);
      onClose();
    } catch (e) {
      setError(e?.response?.data?.detail ?? e?.response?.data?.message ?? 'Save failed.');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden" style={{ fontFamily: 'Inter, sans-serif' }}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#e6e8ea] flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-[#191c1e]">
            {isEdit ? 'Edit Delivery Zone' : 'Create Delivery Zone'}
          </h3>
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
            {/* Zone name */}
            <div className="col-span-1 sm:col-span-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">Zone Name *</label>
              <input value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="e.g. Dubai, Sharjah & Ajman"
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#2db465]" />
            </div>

            {/* Coverage areas */}
            <div className="col-span-1 sm:col-span-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">
                Coverage Areas <span className="normal-case font-normal text-[#9b9ea4]">(comma separated)</span>
              </label>
              <input value={form.areas} onChange={e => set('areas', e.target.value)}
                placeholder="e.g. Dubai, Deira, Bur Dubai"
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#2db465]" />
            </div>

            {/* Free threshold */}
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">
                Free Threshold (AED)
              </label>
              <input type="number" min="0" value={form.free_threshold} onChange={e => set('free_threshold', e.target.value)}
                placeholder="e.g. 200"
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#2db465]" />
              <p className="text-[10px] text-[#9b9ea4] mt-0.5">Orders at or above this get free delivery</p>
            </div>

            {/* Delivery fee */}
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">
                Delivery Fee (AED) *
              </label>
              <input type="number" min="0" value={form.delivery_fee} onChange={e => set('delivery_fee', e.target.value)}
                placeholder="e.g. 10"
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#2db465]" />
              <p className="text-[10px] text-[#9b9ea4] mt-0.5">Applied when order is below threshold</p>
            </div>

            {/* COD surcharge */}
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">
                COD Surcharge (AED)
              </label>
              <input type="number" min="0" value={form.cod_surcharge} onChange={e => set('cod_surcharge', e.target.value)}
                placeholder="e.g. 10"
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#2db465]" />
              <p className="text-[10px] text-[#9b9ea4] mt-0.5">Added on top when paying Cash on Delivery</p>
            </div>

            {/* Estimated delivery time */}
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#76777d] mb-1 block">
                Estimated Delivery Time
              </label>
              <input value={form.estimated_time} onChange={e => set('estimated_time', e.target.value)}
                placeholder="e.g. Same Day, 1-2 Days"
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#2db465]" />
            </div>

            {/* Active toggle */}
            <div className="col-span-1 sm:col-span-2 flex items-center justify-between py-2 px-3 bg-[#f7f9fb] rounded-lg border border-[#e6e8ea]">
              <span className="text-[13px] font-semibold text-[#191c1e]">Active</span>
              <button onClick={() => set('is_active', !form.is_active)}>
                {form.is_active
                  ? <BsToggleOn size={28} className="text-[#2db465]" />
                  : <BsToggleOff size={28} className="text-[#c6c6cd]" />}
              </button>
            </div>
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
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Zone'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function DeliveryzonesManagement() {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalZone, setModalZone] = useState(null); // null=closed, {}=create, zone=edit
  const [toggling, setToggling] = useState(null);   // id being toggled
  const [deleting, setDeleting] = useState(null);   // id being deleted
  const [confirmDelete, setConfirmDelete] = useState(null); // zone to confirm delete

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    try {
      setLoading(true); setError(null);
      const data = await getDeliveryZones();
      const results = data?.results ?? data ?? [];
      // Always use API data — no default fallback when API responds
      setZones(Array.isArray(results) ? results.map(mapZone) : []);
    } catch (e) {
      console.error('[DeliveryZones] load failed:', e?.response?.status);
      // Only show defaults if API is completely unavailable
      setZones(DEFAULT_ZONES);
      setError(null);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Toggle ────────────────────────────────────────────────────────────────
  const handleToggle = async (zone) => {
    if (!zone.id) return; // can't toggle unsaved zone
    setToggling(zone.id);
    try {
      const res = await toggleDeliveryZone(zone.id);
      const updated = res?.zone ?? res;
      setZones(prev => prev.map(z =>
        z.id === zone.id ? { ...z, is_active: updated?.is_active ?? !z.is_active } : z
      ));
    } catch (e) {
      alert(e?.response?.data?.detail ?? 'Toggle failed.');
    } finally { setToggling(null); }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async (zone) => {
    if (!zone.id) { setZones(prev => prev.filter(z => z !== zone)); setConfirmDelete(null); return; }
    setDeleting(zone.id);
    try {
      await deleteDeliveryZone(zone.id);
      setZones(prev => prev.filter(z => z.id !== zone.id));
    } catch (e) {
      alert(e?.response?.data?.detail ?? 'Delete failed.');
    } finally { setDeleting(null); setConfirmDelete(null); }
  };

  // ── Save from modal ───────────────────────────────────────────────────────
  const handleSaved = (saved, isEdit) => {
    if (isEdit) {
      setZones(prev => prev.map(z => z.id === saved.id ? saved : z));
    } else {
      setZones(prev => [...prev, saved]);
    }
  };

  return (
    <div className="p-4 sm:p-6 h-full overflow-hidden flex flex-col font-['Inter'] bg-[#f2f4f6] text-[#191c1e] antialiased gap-4">

      {/* Page header — just Add Zone button */}
      <div className="flex items-center justify-end flex-shrink-0">
        <button onClick={() => setModalZone({})}
          className="flex items-center gap-2 px-4 py-2 bg-[#2db465] text-white text-[13px] font-bold rounded-xl hover:bg-[#1a4d2e] transition-colors">
          <MdOutlineAdd size={16} /> Add Zone
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#e6e8ea] shadow-sm overflow-hidden flex flex-col flex-1 min-h-0">
        {/* Header */}
        <div className="px-5 py-3 bg-[#eaf7ef] border-b border-[#e6e8ea] flex items-center justify-between">
          <span className="text-[13px] font-bold text-[#191c1e]">
            All zones <span className="text-[#76777d] font-normal">({zones.length})</span>
          </span>
        </div>

        {loading ? <Spinner /> : error ? (
          <div className="flex flex-col items-center py-10">
            <p className="text-[13px] text-red-500 mb-2">{error}</p>
            <button onClick={load} className="text-[12px] text-[#2db465] underline">Retry</button>
          </div>
        ) : zones.length === 0 ? (
          <p className="text-center py-10 text-[13px] text-[#76777d]">No delivery zones configured yet.</p>
        ) : (
          <div className="overflow-x-auto overflow-y-auto flex-1 [scrollbar-width:thin] [scrollbar-color:#c6c6cd_transparent]">
            <div className="min-w-[900px]">
              <table className="w-full text-left">
                <thead className="bg-[#f2f4f6] sticky top-0 z-10">
                  <tr>
                    {['Zone', 'Coverage', 'Free Threshold', 'Delivery Fee', 'COD Surcharge', 'Est. Time', 'Active', 'Actions'].map(h => (
                      <th key={h} className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#76777d]">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e6e8ea]">
                  {zones.map((zone, i) => (
                    <tr key={zone.id ?? i} className="hover:bg-[#f2fbf6] transition-colors group">
                      {/* Zone name */}
                      <td className="px-5 py-3">
                        <p className="text-[13px] font-semibold text-[#191c1e] group-hover:text-[#2db465] transition-colors">{zone.name}</p>
                        {!zone.id && <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">Not saved</span>}
                      </td>

                      {/* Coverage areas */}
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(zone.areas ?? []).map(a => (
                            <span key={a} className="text-[11px] bg-[#f2f4f6] text-[#45464d] px-2 py-0.5 rounded-full">{a}</span>
                          ))}
                        </div>
                      </td>

                      {/* Free threshold */}
                      <td className="px-5 py-3 text-[13px] font-semibold text-[#191c1e]">
                        AED {zone.free_threshold.toLocaleString()}
                      </td>

                      {/* Delivery fee */}
                      <td className="px-5 py-3 text-[13px] font-semibold text-[#191c1e]">
                        AED {zone.delivery_fee.toLocaleString()}
                      </td>

                      {/* COD surcharge */}
                      <td className="px-5 py-3 text-[13px] font-semibold text-[#191c1e]">
                        AED {zone.cod_surcharge.toLocaleString()}
                      </td>

                      {/* Estimated time */}
                      <td className="px-5 py-3 text-[13px] text-[#45464d]">
                        {zone.estimated_time || '—'}
                      </td>

                      {/* Active toggle */}
                      <td className="px-5 py-3">
                        <button
                          onClick={() => handleToggle(zone)}
                          disabled={toggling === zone.id || !zone.id}
                          className="disabled:opacity-40 transition-opacity"
                          title={zone.id ? '' : 'Save zone first to toggle'}
                        >
                          {zone.is_active
                            ? <BsToggleOn size={26} className="text-[#2db465]" />
                            : <BsToggleOff size={26} className="text-[#c6c6cd]" />}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => setModalZone(zone)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#e6e8ea] text-[#45464d] transition-colors"
                            title="Edit">
                            <MdOutlineEdit size={15} />
                          </button>
                          <button onClick={() => setConfirmDelete(zone)}
                            disabled={deleting === zone.id}
                            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-red-500 transition-colors disabled:opacity-40"
                            title="Delete">
                            <MdOutlineDelete size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit modal */}
      {modalZone !== null && (
        <ZoneModal
          zone={modalZone.name !== undefined ? modalZone : null}
          onClose={() => setModalZone(null)}
          onSaved={handleSaved}
        />
      )}

      {/* Delete confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center" style={{ fontFamily: 'Inter, sans-serif' }}>
            <MdOutlineDelete size={32} className="text-red-500 mx-auto mb-3" />
            <h3 className="text-[15px] font-bold text-[#191c1e] mb-1">Delete "{confirmDelete.name}"?</h3>
            <p className="text-[12px] text-[#76777d] mb-5">This action cannot be undone.</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-[13px] font-semibold text-[#45464d] border border-[#c6c6cd] rounded-lg hover:bg-[#f2f4f6]">
                Cancel
              </button>
              <button onClick={() => handleDelete(confirmDelete)} disabled={deleting === confirmDelete.id}
                className="px-5 py-2 text-[13px] font-bold bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors">
                {deleting === confirmDelete.id ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
