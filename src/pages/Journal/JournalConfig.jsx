import React, { useState, useEffect } from "react";
import { 
  BookOpen, 
  Plus, 
  Trash2, 
  Edit2, 
  Store, 
  CheckCircle, 
  XCircle, 
  RefreshCw, 
  Sliders, 
  SlidersHorizontal,
  Info,
  Layers,
  Search,
  Loader2
} from "lucide-react";
import { 
  fetchStoresWithBooksConfig, 
  fetchStoresWithoutBooksConfig, 
  fetchZohoBooksConfig, 
  createZohoBooksConfig, 
  updateZohoBooksConfig, 
  deleteZohoBooksConfig 
} from "../../services/zohoBooksService";
import { showToast } from "../../utils/toast";
import { toast } from "react-toastify";
import JournalDetails from "../../components/journaldetails";

function JournalConfig() {
  // Lists
  const [configuredStores, setConfiguredStores] = useState([]);
  const [unconfiguredStores, setUnconfiguredStores] = useState([]);
  
  // Loading & State
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Drawer state for details
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedStoreId, setSelectedStoreId] = useState(null);
  const [selectedStoreName, setSelectedStoreName] = useState("");

  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    store_id: "",
    deposit_account_id: "",
    deposit_account_name: "",
    charge_account_id: "",
    charge_account_name: "",
    vat_account_id: "",
    vat_account_name: "",
    gateway_charge_rate: "0.00",
    paylink_charge_rate: "0.00",
    cod_charge_rate: "0.00",
    gateway_vat_rate: "0.00",
    paylink_vat_rate: "0.00",
    cod_vat_rate: "0.00",
    journal_gateway_enabled: false,
    journal_paylink_enabled: false,
    journal_cod_enabled: false,
  });

  // Selected config for detail view / editing
  const [selectedConfig, setSelectedConfig] = useState(null);

  // Fetch all data
  const loadData = async () => {
    try {
      setLoading(true);
      const [configured, unconfigured] = await Promise.all([
        fetchStoresWithBooksConfig(),
        fetchStoresWithoutBooksConfig()
      ]);

      // Extract results from paginated responses
      const configuredList = configured?.results || (Array.isArray(configured) ? configured : []);
      const unconfiguredList = unconfigured?.results || (Array.isArray(unconfigured) ? unconfigured : []);

      // Fetch Zoho Books Config for each configured store in parallel and merge properties
      const configuredWithDetails = await Promise.all(
        configuredList.map(async (store) => {
          try {
            const config = await fetchZohoBooksConfig({ store_id: store.store_id });
            const configObj = Array.isArray(config) ? config[0] : config;
            return {
              ...store,
              ...configObj
            };
          } catch (e) {
            console.error(`Failed to fetch Zoho Books config for store_id ${store.store_id}`, e);
            return store;
          }
        })
      );

      setConfiguredStores(configuredWithDetails);
      setUnconfiguredStores(unconfiguredList);
    } catch (error) {
      console.error("Failed to load store configurations", error);
      showToast.error("Failed to load store configurations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Open modal for creating new config
  const handleCreateOpen = () => {
    setIsEditing(false);
    setSelectedConfig(null);
    setFormData({
      store_id: unconfiguredStores[0]?.store_id || "",
      deposit_account_id: "",
      deposit_account_name: "",
      charge_account_id: "",
      charge_account_name: "",
      vat_account_id: "",
      vat_account_name: "",
      gateway_charge_rate: "2.5000",
      paylink_charge_rate: "2.5000",
      cod_charge_rate: "1.6000",
      gateway_vat_rate: "5.0000",
      paylink_vat_rate: "5.0000",
      cod_vat_rate: "5.0000",
      journal_gateway_enabled: false,
      journal_paylink_enabled: true,
      journal_cod_enabled: true,
    });
    setIsModalOpen(true);
  };

  // Open modal for editing existing config
  const handleEditOpen = async (store) => {
    try {
      setActionLoading(true);
      // Fetch details of this specific config
      const details = await fetchZohoBooksConfig({ store_id: store.store_id });
      const config = Array.isArray(details) ? details[0] : details;
      
      if (!config) {
        showToast.error("Configuration details not found");
        return;
      }

      setIsEditing(true);
      setSelectedConfig(config);
      setFormData({
        store_id: store.store_id,
        deposit_account_id: config.deposit_account_id || "",
        deposit_account_name: config.deposit_account_name || "",
        charge_account_id: config.charge_account_id || "",
        charge_account_name: config.charge_account_name || "",
        vat_account_id: config.vat_account_id || "",
        vat_account_name: config.vat_account_name || "",
        gateway_charge_rate: config.gateway_charge_rate || "0.0000",
        paylink_charge_rate: config.paylink_charge_rate || "0.0000",
        cod_charge_rate: config.cod_charge_rate || "0.0000",
        gateway_vat_rate: config.gateway_vat_rate || "0.0000",
        paylink_vat_rate: config.paylink_vat_rate || "0.0000",
        cod_vat_rate: config.cod_vat_rate || "0.0000",
        journal_gateway_enabled: config.journal_gateway_enabled ?? false,
        journal_paylink_enabled: config.journal_paylink_enabled ?? false,
        journal_cod_enabled: config.journal_cod_enabled ?? false,
      });
      setIsModalOpen(true);
    } catch (error) {
      showToast.error("Failed to load configuration details");
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Form Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      if (isEditing) {
        await updateZohoBooksConfig(formData, { store_id: formData.store_id });
        showToast.success("Zoho Books configuration updated successfully");
      } else {
        await createZohoBooksConfig(formData);
        showToast.success("Zoho Books configuration created successfully");
      }
      setIsModalOpen(false);
      loadData();
    } catch (error) {
      const msg = error?.response?.data?.message || "Failed to save configuration";
      showToast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  // Execute actual deletion
  const executeDelete = async (storeId) => {
    setActionLoading(true);
    try {
      await deleteZohoBooksConfig({ store_id: storeId });
      showToast.success("Configuration deleted successfully");
      loadData();
    } catch (error) {
      showToast.error("Failed to delete configuration");
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Delete Configuration via Custom Toast Confirmation
  const handleDelete = (storeId) => {
    const toastId = toast.warn(
      <div className="flex flex-col gap-2.5 p-1 font-['Inter']">
        <p className="text-xs font-semibold text-slate-800">
          Are you sure you want to delete this Zoho Books configuration?
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => toast.dismiss(toastId)}
            className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-lg transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              toast.dismiss(toastId);
              executeDelete(storeId);
            }}
            className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded-lg transition-all shadow-sm cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>,
      {
        position: "top-center",
        autoClose: false,
        closeOnClick: false,
        closeButton: false,
        draggable: false,
      }
    );
  };

  // Handle Row Click to Open Details Drawer
  const handleRowClick = (store) => {
    setSelectedStoreId(store.store_id);
    setSelectedStoreName(store.name);
    setIsDrawerOpen(true);
  };

  // Filtered configured stores based on search query
  const filteredConfiguredStores = configuredStores.filter(store => 
    store.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    store.slug?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 font-['Inter']">
      
      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 flex items-center gap-2">
            <BookOpen className="text-emerald-500" size={28} />
            Journal Configuration
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure integrations and journal synchronization between your stores and Zoho Books.
          </p>
        </div>
        
        <button
          onClick={handleCreateOpen}
          disabled={unconfiguredStores.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-md shadow-emerald-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus size={18} />
          New Configuration
        </button>
      </div>

      {/* ── Stats Summary ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-500">
            <Store size={22} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Stores</p>
            <p className="text-2xl font-bold text-slate-800 mt-0.5">
              {configuredStores.length + unconfiguredStores.length}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-500">
            <CheckCircle size={22} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Configured</p>
            <p className="text-2xl font-bold text-indigo-600 mt-0.5">
              {configuredStores.length}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-amber-500">
            <XCircle size={22} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Unconfigured</p>
            <p className="text-2xl font-bold text-amber-500 mt-0.5">
              {unconfiguredStores.length}
            </p>
          </div>
        </div>
      </div>

      {/* ── Main Panel ── */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        
        {/* Table Controls */}
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search stores..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
            />
          </div>
          
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-3.5 py-2 text-slate-600 hover:text-emerald-600 hover:bg-slate-50 rounded-xl transition-all text-sm font-medium"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh List
          </button>
        </div>

        {/* Configurations List */}
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="animate-spin text-emerald-500" size={32} />
            <p className="text-sm text-slate-500 font-medium">Fetching configurations...</p>
          </div>
        ) : filteredConfiguredStores.length === 0 ? (
          <div className="p-16 text-center max-w-md mx-auto space-y-4">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-400">
              <SlidersHorizontal size={28} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">No configurations found</h3>
              <p className="text-sm text-slate-500 mt-1">
                {searchQuery ? "No configured stores match your search term." : "Setup your first store to sync journal entries with Zoho Books."}
              </p>
            </div>
            {!searchQuery && unconfiguredStores.length > 0 && (
              <button
                onClick={handleCreateOpen}
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-sm font-semibold rounded-xl transition-all"
              >
                <Plus size={16} />
                Configure a Store
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-4 px-6">Store Details</th>
                  <th className="py-4 px-6">Zoho Org ID</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                {filteredConfiguredStores.map((store) => (
                  <tr 
                    key={store.store_id} 
                    onClick={() => handleRowClick(store)}
                    className="hover:bg-slate-50/50 transition-all cursor-pointer"
                  >
                    {/* Store Info */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        {store.logo_url ? (
                          <img src={store.logo_url} alt={store.name} className="w-10 h-10 object-contain rounded-xl border border-slate-100 p-1 bg-white" />
                        ) : (
                          <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                            <Store size={18} />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-slate-800">{store.name}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{store.slug || `ID: ${store.store_id}`}</p>
                        </div>
                      </div>
                    </td>
                    
                    {/* Org ID */}
                    <td className="py-4 px-6 font-mono text-xs text-slate-600">
                      {store.zoho_books_org_id || store.zoho_org_id || "—"}
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEditOpen(store); }}
                          className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                          title="Edit configuration"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDelete(store.store_id); }}
                          className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                          title="Delete configuration"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Configuration Modal ── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-sm p-4 overflow-y-auto">
          <div 
            className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl border border-slate-100 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <Sliders size={18} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-850">
                    {isEditing ? "Edit Zoho Config" : "Configure Store Integration"}
                  </h2>
                  <p className="text-[11px] text-slate-550">
                    {isEditing ? "Modify accounts, charge rates and sync settings" : "Link store accounts with Zoho Books"}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 text-red-500 hover:text-red-600 transition-all text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              {/* Store Selector (Create mode only) */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">Store</label>
                {isEditing ? (
                  <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                    <Store size={16} className="text-slate-400" />
                    <span className="text-sm font-medium text-slate-700">
                      {configuredStores.find(s => s.store_id === formData.store_id)?.name || formData.store_name || "Store"}
                    </span>
                  </div>
                ) : (
                  <select
                    value={formData.store_id}
                    onChange={(e) => setFormData({ ...formData, store_id: Number(e.target.value) })}
                    className="w-full h-11 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-medium"
                    required
                  >
                    <option value="" disabled>Select a Store</option>
                    {unconfiguredStores.map(store => (
                      <option key={store.store_id} value={store.store_id}>{store.name}</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Account Settings */}
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-1">
                  <Layers size={14} className="text-emerald-500" />
                  Account Settings
                </p>
                
                {/* Deposit Account */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Deposit Account ID</label>
                    <input
                      type="text"
                      placeholder="Enter Deposit Account ID"
                      value={formData.deposit_account_id}
                      onChange={(e) => setFormData({ ...formData, deposit_account_id: e.target.value })}
                      className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Deposit Account Name</label>
                    <input
                      type="text"
                      placeholder="Enter Deposit Account Name"
                      value={formData.deposit_account_name}
                      onChange={(e) => setFormData({ ...formData, deposit_account_name: e.target.value })}
                      className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                      required
                    />
                  </div>
                </div>

                {/* Charge Account */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Charge Account ID</label>
                    <input
                      type="text"
                      placeholder="Enter Charge Account ID"
                      value={formData.charge_account_id}
                      onChange={(e) => setFormData({ ...formData, charge_account_id: e.target.value })}
                      className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Charge Account Name</label>
                    <input
                      type="text"
                      placeholder="Enter Charge Account Name"
                      value={formData.charge_account_name}
                      onChange={(e) => setFormData({ ...formData, charge_account_name: e.target.value })}
                      className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                      required
                    />
                  </div>
                </div>

                {/* VAT Account */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">VAT Account ID</label>
                    <input
                      type="text"
                      placeholder="Enter VAT Account ID"
                      value={formData.vat_account_id}
                      onChange={(e) => setFormData({ ...formData, vat_account_id: e.target.value })}
                      className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">VAT Account Name</label>
                    <input
                      type="text"
                      placeholder="Enter VAT Account Name"
                      value={formData.vat_account_name}
                      onChange={(e) => setFormData({ ...formData, vat_account_name: e.target.value })}
                      className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Charge & VAT Rates Settings */}
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-1">
                  <SlidersHorizontal size={14} className="text-emerald-500" />
                  Charge & VAT Rates (%)
                </p>

                <div className="grid grid-cols-3 gap-4">
                  {/* Gateway Rates */}
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                    <p className="text-xs font-bold text-slate-700">Gateway</p>
                    <div>
                      <label className="block text-[10px] text-slate-400 font-semibold mb-1 uppercase">Charge Rate (%)</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={formData.gateway_charge_rate}
                        onChange={(e) => setFormData({ ...formData, gateway_charge_rate: e.target.value })}
                        className="w-full h-9 px-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-emerald-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 font-semibold mb-1 uppercase">VAT Rate (%)</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={formData.gateway_vat_rate}
                        onChange={(e) => setFormData({ ...formData, gateway_vat_rate: e.target.value })}
                        className="w-full h-9 px-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-emerald-500"
                        required
                      />
                    </div>
                  </div>

                  {/* Paylink Rates */}
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                    <p className="text-xs font-bold text-slate-700">Paylink</p>
                    <div>
                      <label className="block text-[10px] text-slate-400 font-semibold mb-1 uppercase">Charge Rate (%)</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={formData.paylink_charge_rate}
                        onChange={(e) => setFormData({ ...formData, paylink_charge_rate: e.target.value })}
                        className="w-full h-9 px-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-emerald-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 font-semibold mb-1 uppercase">VAT Rate (%)</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={formData.paylink_vat_rate}
                        onChange={(e) => setFormData({ ...formData, paylink_vat_rate: e.target.value })}
                        className="w-full h-9 px-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-emerald-500"
                        required
                      />
                    </div>
                  </div>

                  {/* COD Rates */}
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                    <p className="text-xs font-bold text-slate-700">COD</p>
                    <div>
                      <label className="block text-[10px] text-slate-400 font-semibold mb-1 uppercase">Charge Rate (%)</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={formData.cod_charge_rate}
                        onChange={(e) => setFormData({ ...formData, cod_charge_rate: e.target.value })}
                        className="w-full h-9 px-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-emerald-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 font-semibold mb-1 uppercase">VAT Rate (%)</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={formData.cod_vat_rate}
                        onChange={(e) => setFormData({ ...formData, cod_vat_rate: e.target.value })}
                        className="w-full h-9 px-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-emerald-500"
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Sync Options */}
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-1">
                  <Info size={14} className="text-emerald-500" />
                  Journal automation Switches
                </p>

                <div className="grid grid-cols-3 gap-4">
                  {/* Gateway Sync Switch */}
                  <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-xs font-bold text-slate-700">Gateway</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.journal_gateway_enabled}
                        onChange={(e) => setFormData({ ...formData, journal_gateway_enabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                    </label>
                  </div>

                  {/* Paylink Sync Switch */}
                  <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-xs font-bold text-slate-700">Paylink</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.journal_paylink_enabled}
                        onChange={(e) => setFormData({ ...formData, journal_paylink_enabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                    </label>
                  </div>

                  {/* COD Sync Switch */}
                  <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-xs font-bold text-slate-700">COD</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.journal_cod_enabled}
                        onChange={(e) => setFormData({ ...formData, journal_cod_enabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center gap-3 pt-4 border-t border-slate-100 justify-end">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 border border-slate-200 text-slate-700 text-sm font-semibold rounded-xl hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-emerald-500/10 flex items-center gap-2"
                >
                  {actionLoading && <Loader2 size={16} className="animate-spin" />}
                  {isEditing ? "Save Changes" : "Save Configuration"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Journal Details Drawer ── */}
      <JournalDetails 
        isOpen={isDrawerOpen} 
        onClose={() => setIsDrawerOpen(false)} 
        storeId={selectedStoreId} 
        storeName={selectedStoreName} 
      />
    </div>
  );
}

export default JournalConfig;
