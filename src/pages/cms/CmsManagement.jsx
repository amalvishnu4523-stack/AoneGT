import { useState, useEffect, useCallback } from 'react';
import { HiOutlinePhotograph, HiOutlineOfficeBuilding, HiOutlineQuestionMarkCircle, HiOutlineDocumentText } from 'react-icons/hi';
import { MdOutlineDragIndicator, MdOutlineDelete, MdOutlineAdd, MdOutlineEdit, MdOutlineCheck, MdOutlineClose } from 'react-icons/md';
import { BsToggleOn, BsToggleOff, BsArrowUp, BsArrowDown } from 'react-icons/bs';
import {
  fetchStoresList, toggleStoreVisibility, reorderStores,
  fetchBannersList, createBanner, deleteBanner, reorderBanners,
  fetchFaqsList, createFaq, updateFaq, deleteFaq,
  fetchPagesList, updatePage,
} from '../../services/cmsService';

// ── Tab config ────────────────────────────────────────────────────────────────
const TABS = [
  { key: 'stores', label: 'Store Visibility', icon: HiOutlineOfficeBuilding },
  { key: 'banners', label: 'Banner Management', icon: HiOutlinePhotograph },
  { key: 'faq', label: 'FAQ', icon: HiOutlineQuestionMarkCircle, },
  { key: 'policies', label: 'Terms & Privacy', icon: HiOutlineDocumentText, },
];

// ── Shared UI helpers ─────────────────────────────────────────────────────────
function SectionCard({ children, className = '' }) {
  return <div className={`bg-white border border-[#e6e8ea] rounded-2xl overflow-hidden ${className}`}>{children}</div>;
}

function CardHead({ title, action }) {
  return (
    <div className="px-5 py-3.5 bg-[#f7f9fb] border-b border-[#e6e8ea] flex items-center justify-between">
      <span className="text-[13px] font-semibold text-[#191c1e]">{title}</span>
      {action}
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="w-5 h-5 border-2 border-[#3980f4] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function ErrorMsg({ msg, onRetry }) {
  return (
    <div className="flex flex-col items-center py-10 text-[#76777d]">
      <p className="text-[13px] text-red-500 mb-2">{msg}</p>
      {onRetry && <button onClick={onRetry} className="text-[12px] text-[#3980f4] underline">Retry</button>}
    </div>
  );
}

// ── Normalise helpers ─────────────────────────────────────────────────────────
const mapStore = (raw, idx) => ({
  id: raw.id ?? raw.store_id,
  name: raw.name ?? raw.store_name ?? '—',
  category: raw.category ?? raw.store_type ?? raw.category_name ?? '—',
  active: raw.is_active ?? true,   // status badge
  visible: raw.is_active ?? true,   // toggle (API uses is_active to control visibility)
  order: idx + 1,
});

const mapBanner = (raw, idx) => ({
  id: raw.id ?? raw.banner_id,
  title: raw.title ?? '—',
  subtitle: raw.subtitle ?? '',
  link: raw.link_url ?? raw.link ?? '',
  image: raw.image_url ?? raw.image ?? null,
  order: raw.sort_order ?? idx + 1,
  storeId: raw.store_id,
  storeName: raw.store_name ?? '',
});

const mapFaq = (raw) => {
  const id = raw.faq_id ?? raw.id ?? raw.pk;
  if (!id) console.warn('[mapFaq] could not find id in FAQ object:', raw);
  return {
    id,
    question: raw.question ?? '—',
    answer: raw.answer ?? '—',
  };
};

const mapPage = (raw) => ({
  id: raw.page_id ?? raw.id ?? raw.pk,
  slug: raw.slug ?? raw.page_type ?? '',
  title: raw.title ?? '',
  content: raw.content ?? raw.body ?? '',
});

// ── Store Visibility tab ──────────────────────────────────────────────────────
function StoresTab({ onStoresLoaded }) {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toggling, setToggling] = useState(null);
  const [toggleError, setToggleError] = useState(null);
  const [reordering, setReordering] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true); setError(null);
      const data = await fetchStoresList();
      const results = data?.results ?? data ?? [];
      const mapped = results.map(mapStore);
      setStores(mapped);
      onStoresLoaded?.(mapped); // share with parent for banner store selector
    } catch (e) {
      console.error('[Stores] load failed:', e);
      setError('Failed to load stores.');
    } finally {
      setLoading(false);
    }
  }, [onStoresLoaded]);

  useEffect(() => { load(); }, [load]);

  const toggle = async (id) => {
    const store = stores.find(s => s.id === id);
    if (!store) return;
    const next = !store.visible;
    setToggling(id);
    setToggleError(null);
    try {
      const res = await toggleStoreVisibility(id, next);
      const updated = res?.store;
      setStores(prev => prev.map(s => s.id === id ? {
        ...s,
        active: updated?.is_active ?? next,
        visible: updated?.is_active ?? next,  // both driven by is_active
      } : s));
    } catch (e) {
      const errData = e?.response?.data;
      const msg = errData?.detail ?? errData?.message ?? errData?.is_visible?.[0] ?? e?.message ?? 'Failed';
      console.error('[Stores] toggle failed:', e?.response?.status, JSON.stringify(errData));
      setToggleError(`Could not update "${store.name}": ${msg}`);
    } finally {
      setToggling(null);
    }
  };

  const move = async (id, dir) => {
    const idx = stores.findIndex(s => s.id === id);
    const swap = idx + dir;
    if (swap < 0 || swap >= stores.length) return;

    const next = [...stores];
    [next[idx], next[swap]] = [next[swap], next[idx]];
    const reordered = next.map((s, i) => ({ ...s, order: i + 1 }));
    setStores(reordered);

    setReordering(true);
    try {
      await reorderStores({ stores: reordered.map(s => ({ id: s.id, sort_order: s.order - 1 })) });
    } catch (e) {
      console.error('[Stores] reorder failed:', e);
      // Revert to previous
      setStores(stores);
    } finally {
      setReordering(false);
    }
  };

  if (loading) return <SectionCard><Spinner /></SectionCard>;
  if (error) return <SectionCard><ErrorMsg msg={error} onRetry={load} /></SectionCard>;

  return (
    <SectionCard>
      <CardHead title={`All stores (${stores.length})`} action={reordering ? <span className="text-[11px] text-[#76777d]">Saving order…</span> : null} />
      {toggleError && (
        <div className="px-5 py-2 bg-red-50 border-b border-red-100 text-[12px] text-red-600 flex items-center justify-between">
          <span>{toggleError}</span>
          <button onClick={() => setToggleError(null)} className="text-red-400 hover:text-red-600 ml-3 font-bold">✕</button>
        </div>
      )}
      {stores.length === 0 ? (
        <p className="p-6 text-center text-[13px] text-[#76777d]">No stores found.</p>
      ) : (
        <div className="overflow-x-auto [scrollbar-width:thin] [scrollbar-color:#c6c6cd_transparent]">
          <div className="min-w-[800px]">
            <table className="w-full text-left">
              <thead className="bg-[#f2f4f6]">
                <tr>
              {['Order', 'Store Name', 'Category', 'Status', 'Visible', 'Reorder'].map(h => (
                <th key={h} className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#76777d]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e6e8ea]">
            {stores.map((store, idx) => (
              <tr key={store.id} className="hover:bg-[#f7f9fb] transition-colors">
                <td className="px-5 py-3 text-[13px] font-mono text-[#76777d]">#{store.order}</td>
                <td className="px-5 py-3">
                  <p className="text-[13px] font-semibold text-[#191c1e]">{store.name}</p>
                </td>
                <td className="px-5 py-3">
                  <span className="text-[12px] bg-[#f2f4f6] text-[#45464d] px-2.5 py-0.5 rounded-full">{store.category}</span>
                </td>
                <td className="px-5 py-3">
                  <span className={`text-[11px] font-semibold px-2.5 py-[3px] rounded-full ${store.active ? 'bg-[#f0fdf4] text-[#166534]' : 'bg-[#f2f4f6] text-[#76777d]'}`}>
                    {store.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <button
                    onClick={() => toggle(store.id)}
                    disabled={toggling === store.id}
                    className="flex items-center gap-1.5 transition-opacity disabled:opacity-40"
                  >
                    {toggling === store.id ? (
                      <div className="w-6 h-4 flex items-center justify-center">
                        <div className="w-3.5 h-3.5 border-2 border-[#3980f4] border-t-transparent rounded-full animate-spin" />
                      </div>
                    ) : store.visible ? (
                      <BsToggleOn size={26} className="text-[#3980f4]" />
                    ) : (
                      <BsToggleOff size={26} className="text-[#c6c6cd]" />
                    )}
                  </button>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-1">
                    <button disabled={idx === 0} onClick={() => move(store.id, -1)}
                      className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#e6e8ea] disabled:opacity-30 transition-colors">
                      <BsArrowUp size={13} />
                    </button>
                    <button disabled={idx === stores.length - 1} onClick={() => move(store.id, 1)}
                      className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#e6e8ea] disabled:opacity-30 transition-colors">
                      <BsArrowDown size={13} />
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
    </SectionCard>
  );
}

// ── Banner Management tab ─────────────────────────────────────────────────────
function BannersTab({ stores }) {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  // form uses API field names exactly
  const [form, setForm] = useState({ store_id: '', title: '', subtitle: '', image_url: '', link_url: '' });
  const [saving, setSaving] = useState(false);
  const [dragIdx, setDragIdx] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true); setError(null);
      const data = await fetchBannersList();
      const results = data?.results ?? data ?? [];
      setBanners(results.map(mapBanner));
    } catch (e) {
      console.error('[Banners] load failed:', e);
      setError('Failed to load banners.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Fetch stores for the selector if not provided by parent (user lands directly on Banners tab)
  const [localStores, setLocalStores] = useState([]);
  useEffect(() => {
    if ((stores ?? []).length === 0) {
      fetchStoresList().then(data => {
        const results = data?.results ?? data ?? [];
        setLocalStores(results.map(mapStore));
      }).catch(() => { });
    }
  }, []); // eslint-disable-line

  const storeOptions = (stores ?? []).length > 0 ? stores : localStores;

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    // Store the actual File object for multipart upload
    setForm(f => ({ ...f, imageFile: file, image: URL.createObjectURL(file) }));
  };

  const addBanner = async () => {
    if (!form.title.trim() || !form.store_id) return;
    setSaving(true);
    try {
      // Send JSON with exact API field names
      const payload = {
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        image_url: form.image_url.trim(),
        link_url: form.link_url.trim(),
      };
      if (form.store_id) payload.store_id = Number(form.store_id);
      const res = await createBanner(payload);
      const created = res?.banner ?? res;
      setBanners(prev => [...prev, mapBanner(created, prev.length)]);
      setForm({ store_id: '', title: '', subtitle: '', image_url: '', link_url: '' });
      setShowForm(false);
    } catch (e) {
      const msg = e?.response?.data?.detail ?? e?.response?.data?.message ?? JSON.stringify(e?.response?.data) ?? e.message;
      console.error('[Banners] create failed:', msg);
      alert(`Failed to create banner: ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    setBanners(prev => prev.filter(b => b.id !== id));
    try {
      await deleteBanner(id);
    } catch (e) {
      console.error('[Banners] delete failed:', e);
      load(); // refetch to restore correct state
    }
  };

  const move = async (id, dir) => {
    const idx = banners.findIndex(b => b.id === id);
    const swap = idx + dir;
    if (swap < 0 || swap >= banners.length) return;
    const next = [...banners];
    [next[idx], next[swap]] = [next[swap], next[idx]];
    const reordered = next.map((b, i) => ({ ...b, order: i + 1 }));
    setBanners(reordered);
    try {
      await reorderBanners({ banners: reordered.map(b => ({ id: b.id, display_order: b.order })) });
    } catch (e) {
      console.error('[Banners] reorder failed:', e);
      setBanners(banners);
    }
  };

  // Drag-and-drop
  const onDragStart = (idx) => setDragIdx(idx);
  const onDragOver = (e) => e.preventDefault();
  const onDrop = async (dropIdx) => {
    if (dragIdx === null || dragIdx === dropIdx) return;
    const next = [...banners];
    const [item] = next.splice(dragIdx, 1);
    next.splice(dropIdx, 0, item);
    const reordered = next.map((b, i) => ({ ...b, order: i + 1 }));
    setBanners(reordered);
    setDragIdx(null);
    try {
      await reorderBanners({ banners: reordered.map(b => ({ id: b.id, display_order: b.order })) });
    } catch (e) {
      console.error('[Banners] drag-reorder failed:', e);
      setBanners(banners);
    }
  };

  if (loading) return <SectionCard><Spinner /></SectionCard>;
  if (error) return <SectionCard><ErrorMsg msg={error} onRetry={load} /></SectionCard>;

  return (
    <SectionCard>
      <CardHead
        title={`Banners (${banners.length})`}
        action={
          <button onClick={() => setShowForm(v => !v)}
            className="flex items-center gap-1.5 text-[12px] font-semibold text-[#3980f4] hover:underline">
            <MdOutlineAdd size={16} /> Add banner
          </button>
        }
      />

      {/* Add form */}
      {showForm && (
        <div className="p-5 border-b border-[#e6e8ea] bg-[#f7f9fb] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Store selector */}
            <div>
              <label className="text-[11px] font-semibold text-[#76777d] mb-1 block">Store *</label>
              <select
                value={form.store_id}
                onChange={e => setForm(f => ({ ...f, store_id: e.target.value }))}
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] bg-white outline-none focus:border-[#3980f4]"
              >
                <option value="">Select a store…</option>
                {(storeOptions ?? []).map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#76777d] mb-1 block">Title *</label>
              <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="Banner title"
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#3980f4]" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#76777d] mb-1 block">Subtitle</label>
              <input value={form.subtitle} onChange={e => setForm(f => ({ ...f, subtitle: e.target.value }))}
                placeholder="Banner subtitle"
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#3980f4]" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#76777d] mb-1 block">Image URL</label>
              <input value={form.image_url} onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))}
                placeholder="https://example.com/banner.jpg"
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#3980f4]" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#76777d] mb-1 block">Link URL (optional)</label>
              <input value={form.link_url} onChange={e => setForm(f => ({ ...f, link_url: e.target.value }))}
                placeholder="https://example.com/sale"
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#3980f4]" />
            </div>
          </div>
          {form.image_url && (
            <img src={form.image_url} alt="preview"
              className="h-24 rounded-lg object-cover border border-[#e6e8ea]"
              onError={e => { e.target.style.display = 'none'; }} />
          )}
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <button onClick={addBanner} disabled={!form.title.trim() || !form.store_id || saving}
              className="w-full sm:w-auto px-4 py-1.5 bg-[#3980f4] text-white text-[13px] font-semibold rounded-lg hover:bg-[#2563eb] disabled:opacity-50 transition-colors">
              {saving ? 'Saving…' : 'Add banner'}
            </button>
            <button onClick={() => setShowForm(false)}
              className="w-full sm:w-auto px-4 py-1.5 border border-[#c6c6cd] text-[13px] font-semibold text-[#45464d] rounded-lg hover:bg-[#f2f4f6]">
              Cancel
            </button>
          </div>
        </div>
      )}

      {banners.length === 0 ? (
        <p className="p-6 text-center text-[13px] text-[#76777d]">No banners yet. Add your first banner above.</p>
      ) : (
        <div className="divide-y divide-[#e6e8ea]">
          {banners.map((banner, idx) => (
            <div key={banner.id} draggable
              onDragStart={() => onDragStart(idx)} onDragOver={onDragOver} onDrop={() => onDrop(idx)}
              className={`flex items-center gap-4 px-5 py-3.5 hover:bg-[#f7f9fb] transition-colors ${dragIdx === idx ? 'opacity-50' : ''}`}>
              <MdOutlineDragIndicator size={18} className="text-[#c6c6cd] cursor-grab flex-shrink-0" />
              <div className="w-14 h-10 rounded-lg bg-gradient-to-br from-[#3980f4] to-[#8B5CF6] flex items-center justify-center flex-shrink-0 overflow-hidden">
                {banner.image
                  ? <img src={banner.image} alt={banner.title} className="w-full h-full object-cover" />
                  : <HiOutlinePhotograph size={18} className="text-white opacity-70" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-[#191c1e] truncate">{banner.title}</p>
                <p className="text-[11px] text-[#76777d] truncate">{banner.subtitle || '—'}</p>
                {banner.link && <p className="text-[11px] text-[#3980f4] font-mono truncate">{banner.link}</p>}
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button disabled={idx === 0} onClick={() => move(banner.id, -1)}
                  className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#e6e8ea] disabled:opacity-30"><BsArrowUp size={12} /></button>
                <button disabled={idx === banners.length - 1} onClick={() => move(banner.id, 1)}
                  className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#e6e8ea] disabled:opacity-30"><BsArrowDown size={12} /></button>
                <button onClick={() => remove(banner.id)}
                  className="w-7 h-7 flex items-center justify-center rounded hover:bg-red-50 text-red-500 ml-1 transition-colors"><MdOutlineDelete size={15} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

// ── FAQ tab ───────────────────────────────────────────────────────────────────
function FaqTab() {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ question: '', answer: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true); setError(null);
      const data = await fetchFaqsList();
      const results = data?.results ?? data ?? [];
      setFaqs(results.map(mapFaq));
    } catch (e) {
      console.error('[FAQ] load failed:', e);
      setError('Failed to load FAQs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const startEdit = (faq) => {
    if (!faq.id) { console.error('[FAQ] startEdit called with undefined id. Raw faq:', faq); return; }
    setEditId(faq.id);
    setForm({ question: faq.question, answer: faq.answer });
    setShowForm(false);
  };
  const cancelEdit = () => { setEditId(null); setForm({ question: '', answer: '' }); };

  const saveEdit = async () => {
    setSaving(true);
    try {
      await updateFaq(editId, { question: form.question, answer: form.answer });
      setFaqs(prev => prev.map(f => f.id === editId ? { ...f, ...form } : f));
      cancelEdit();
    } catch (e) {
      console.error('[FAQ] update failed:', e);
    } finally {
      setSaving(false);
    }
  };

  const addFaq = async () => {
    if (!form.question.trim() || !form.answer.trim()) return;
    setSaving(true);
    try {
      const res = await createFaq({ question: form.question.trim(), answer: form.answer.trim() });
      const created = res?.faq ?? res?.data ?? res;
      setFaqs(prev => [...prev, mapFaq(created)]);
      setForm({ question: '', answer: '' });
      setShowForm(false);
    } catch (e) {
      console.error('[FAQ] create failed:', e);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    setFaqs(prev => prev.filter(f => f.id !== id));
    try { await deleteFaq(id); }
    catch (e) { console.error('[FAQ] delete failed:', e); load(); }
  };

  if (loading) return <SectionCard><Spinner /></SectionCard>;

  return (
    <div className="space-y-4">

      <SectionCard>
        <CardHead title={`FAQs (${faqs.length})`}
          action={
            <button onClick={() => { setShowForm(v => !v); setEditId(null); setForm({ question: '', answer: '' }); }}
              className="flex items-center gap-1.5 text-[12px] font-semibold text-[#3980f4] hover:underline">
              <MdOutlineAdd size={16} /> Add FAQ
            </button>
          }
        />
        {error && <ErrorMsg msg={error} onRetry={load} />}

        {showForm && (
          <div className="p-5 border-b border-[#e6e8ea] bg-[#f7f9fb] space-y-3">
            <div>
              <label className="text-[11px] font-semibold text-[#76777d] mb-1 block">Question *</label>
              <input value={form.question} onChange={e => setForm(f => ({ ...f, question: e.target.value }))}
                placeholder="Enter question"
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#3980f4]" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#76777d] mb-1 block">Answer *</label>
              <textarea rows={3} value={form.answer} onChange={e => setForm(f => ({ ...f, answer: e.target.value }))}
                placeholder="Enter answer"
                className="w-full border border-[#c6c6cd] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#3980f4] resize-none" />
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <button onClick={addFaq} disabled={!form.question.trim() || !form.answer.trim() || saving}
                className="w-full sm:w-auto px-4 py-1.5 bg-[#3980f4] text-white text-[13px] font-semibold rounded-lg hover:bg-[#2563eb] disabled:opacity-50">
                {saving ? 'Saving…' : 'Add FAQ'}
              </button>
              <button onClick={() => setShowForm(false)}
                className="w-full sm:w-auto px-4 py-1.5 border border-[#c6c6cd] text-[13px] font-semibold text-[#45464d] rounded-lg hover:bg-[#f2f4f6]">Cancel</button>
            </div>
          </div>
        )}

        <div className="divide-y divide-[#e6e8ea]">
          {faqs.length === 0 && !showForm && (
            <p className="p-6 text-center text-[13px] text-[#76777d]">No FAQs yet.</p>
          )}
          {faqs.map((faq, i) => (
            <div key={faq.id ?? i} className="px-5 py-4">
              {editId === faq.id ? (
                <div className="space-y-2">
                  <input value={form.question} onChange={e => setForm(f => ({ ...f, question: e.target.value }))}
                    className="w-full border border-[#3980f4] rounded-lg px-3 py-2 text-[13px] outline-none" />
                  <textarea rows={2} value={form.answer} onChange={e => setForm(f => ({ ...f, answer: e.target.value }))}
                    className="w-full border border-[#3980f4] rounded-lg px-3 py-2 text-[13px] outline-none resize-none" />
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button onClick={saveEdit} disabled={saving}
                      className="flex justify-center sm:justify-start items-center gap-1 px-3 py-1.5 bg-green-600 text-white text-[12px] font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50 w-full sm:w-auto">
                      <MdOutlineCheck size={14} />{saving ? 'Saving…' : 'Save'}
                    </button>
                    <button onClick={cancelEdit}
                      className="flex justify-center sm:justify-start items-center gap-1 px-3 py-1.5 border border-[#c6c6cd] text-[12px] font-semibold text-[#45464d] rounded-lg hover:bg-[#f2f4f6] w-full sm:w-auto">
                      <MdOutlineClose size={14} />Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-bold text-[#76777d]">Q{i + 1}</span>
                      <p className="text-[13px] font-semibold text-[#191c1e]">{faq.question}</p>
                    </div>
                    <p className="text-[13px] text-[#45464d] leading-relaxed">{faq.answer}</p>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button onClick={() => startEdit(faq)}
                      className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#e6e8ea] text-[#45464d] transition-colors">
                      <MdOutlineEdit size={14} />
                    </button>
                    <button onClick={() => remove(faq.id)}
                      className="w-7 h-7 flex items-center justify-center rounded hover:bg-red-50 text-red-500 transition-colors">
                      <MdOutlineDelete size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

// ── Terms & Privacy tab ───────────────────────────────────────────────────────
function PoliciesTab() {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // page id
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true); setError(null);
      const data = await fetchPagesList();
      const results = data?.results ?? data ?? [];
      setPages(results.map(mapPage));
    } catch (e) {
      console.error('[Pages] load failed:', e);
      setError('Failed to load pages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const startEdit = (page) => { setEditing(page.id); setDraft(page.content); };
  const cancel = () => setEditing(null);

  const save = async () => {
    setSaving(true);
    try {
      await updatePage(editing, { content: draft });
      setPages(prev => prev.map(p => p.id === editing ? { ...p, content: draft } : p));
      setEditing(null);
    } catch (e) {
      console.error('[Pages] update failed:', e);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <SectionCard><Spinner /></SectionCard>;

  return (
    <div className="space-y-4">

      {error && <SectionCard><ErrorMsg msg={error} onRetry={load} /></SectionCard>}

      {pages.length === 0 && !loading && !error && (
        <SectionCard>
          <p className="p-6 text-center text-[13px] text-[#76777d]">No pages found in the API.</p>
        </SectionCard>
      )}

      {pages.map(page => (
        <SectionCard key={page.id}>
          <CardHead
            title={page.title || page.slug || `Page ${page.id}`}
            action={
              editing === page.id ? null : (
                <button onClick={() => startEdit(page)}
                  className="flex items-center gap-1.5 text-[12px] font-semibold text-[#3980f4] hover:underline">
                  <MdOutlineEdit size={14} /> Edit
                </button>
              )
            }
          />
          <div className="p-5">
            {editing === page.id ? (
              <div className="space-y-3">
                <textarea rows={8} value={draft} onChange={e => setDraft(e.target.value)}
                  className="w-full border border-[#3980f4] rounded-xl px-4 py-3 text-[13px] text-[#191c1e] outline-none resize-y leading-relaxed focus:ring-1 focus:ring-[#3980f4]" />
                <div className="flex flex-col sm:flex-row gap-2">
                  <button onClick={save} disabled={saving}
                    className="w-full sm:w-auto px-4 py-1.5 bg-[#3980f4] text-white text-[13px] font-semibold rounded-lg hover:bg-[#2563eb] disabled:opacity-50 transition-colors">
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                  <button onClick={cancel}
                    className="w-full sm:w-auto px-4 py-1.5 border border-[#c6c6cd] text-[13px] font-semibold text-[#45464d] rounded-lg hover:bg-[#f2f4f6]">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-[#45464d] leading-relaxed whitespace-pre-wrap">
                {page.content || <span className="italic text-[#9b9ea4]">No content yet.</span>}
              </p>
            )}
          </div>
        </SectionCard>
      ))}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function CmsManagement() {
  const [activeTab, setActiveTab] = useState('stores');
  const [stores, setStoresMain] = useState([]); // shared with BannersTab for store selector

  return (
    <div className="p-4 sm:p-6 h-full overflow-hidden flex flex-col font-['Inter'] bg-[#f2f4f6] text-[#191c1e] antialiased">

      {/* Tab nav */}
      <div className="bg-white rounded-2xl border border-[#c6c6cd] shadow-sm px-5 mb-4 flex-shrink-0 flex items-center gap-1 overflow-x-auto [scrollbar-width:none]">
        {TABS.map(({ key, label, icon: Icon, badge }) => (
          <button key={key} onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-3.5 text-[13px] font-medium border-b-2 whitespace-nowrap transition-colors ${activeTab === key ? 'border-[#3980f4] text-[#3980f4]' : 'border-transparent text-[#76777d] hover:text-[#191c1e]'}`}>
            <Icon size={15} />
            {label}
            {badge && <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">{badge}</span>}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#c6c6cd_transparent] pb-4">
        {activeTab === 'stores' && <StoresTab onStoresLoaded={setStoresMain} />}
        {activeTab === 'banners' && <BannersTab stores={stores} />}
        {activeTab === 'faq' && <FaqTab />}
        {activeTab === 'policies' && <PoliciesTab />}
      </div>
    </div>
  );
}
