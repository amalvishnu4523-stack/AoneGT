// import React, { useState, useEffect } from "react";
// import { 
//   X, 
//   Store, 
//   Layers, 
//   Sliders, 
//   Info, 
//   Calendar, 
//   Loader2, 
//   CheckCircle2, 
//   XCircle,
//   TrendingUp,
//   Percent
// } from "lucide-react";
// import { fetchZohoBooksConfig } from "../../services/zohoBooksService";
// import { showToast } from "../../utils/toast";

// function JournalDetails({ isOpen, onClose, storeId, storeName }) {
//   const [config, setConfig] = useState(null);
//   const [loading, setLoading] = useState(false);

//   useEffect(() => {
//     if (isOpen && storeId) {
//       const loadDetails = async () => {
//         try {
//           setLoading(true);
//           const res = await fetchZohoBooksConfig({ store_id: storeId });
//           const configObj = Array.isArray(res) ? res[0] : res;
//           setConfig(configObj);
//         } catch (err) {
//           console.error("Failed to load journal details:", err);
//           showToast.error("Failed to load configuration details");
//           onClose();
//         } finally {
//           setLoading(false);
//         }
//       };
//       loadDetails();
//     }
//   }, [isOpen, storeId]);

//   if (!isOpen) return null;

//   return (
//     <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs font-['Inter']">
//       {/* Backdrop Overlay */}
//       <div 
//         className="absolute inset-0 transition-opacity" 
//         onClick={onClose} 
//       />

//       {/* Slide-over Drawer Panel */}
//       <div className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-300">
        
//         {/* Header */}
//         <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
//           <div className="flex items-center gap-3">
//             <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
//               <Store size={20} />
//             </div>
//             <div>
//               <h2 className="text-base font-bold text-slate-800">{storeName || "Store Details"}</h2>
//               <p className="text-xs text-slate-500">Zoho Books Configuration & Mappings</p>
//             </div>
//           </div>
//           <button 
//             onClick={onClose}
//             className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 text-red-500 hover:text-red-600 transition-all"
//           >
//             <X size={18} />
//           </button>
//         </div>

//         {/* Content Area */}
//         <div className="flex-1 overflow-y-auto p-6 space-y-6">
//           {loading ? (
//             <div className="h-64 flex flex-col items-center justify-center space-y-3">
//               <Loader2 className="animate-spin text-emerald-500" size={28} />
//               <p className="text-xs text-slate-400 font-medium">Loading details...</p>
//             </div>
//           ) : config ? (
//             <div className="space-y-6">
              
//               {/* Accounts Card */}
//               <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm space-y-4">
//                 <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wider border-b border-slate-50 pb-2">
//                   <Layers size={14} className="text-emerald-500" />
//                   Linked Accounts
//                 </h3>
//                 <div className="space-y-3">
//                   <div className="flex justify-between items-start gap-4">
//                     <div>
//                       <p className="text-[11px] text-slate-450 font-semibold uppercase">Deposit Account</p>
//                       <p className="text-sm font-semibold text-slate-800 mt-0.5">{config.deposit_account_name || "—"}</p>
//                     </div>
//                     <span className="font-mono text-xs text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
//                       {config.deposit_account_id || "—"}
//                     </span>
//                   </div>
                  
//                   <div className="flex justify-between items-start gap-4 pt-2 border-t border-slate-50">
//                     <div>
//                       <p className="text-[11px] text-slate-450 font-semibold uppercase">Charge Account</p>
//                       <p className="text-sm font-semibold text-slate-800 mt-0.5">{config.charge_account_name || "—"}</p>
//                     </div>
//                     <span className="font-mono text-xs text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
//                       {config.charge_account_id || "—"}
//                     </span>
//                   </div>

//                   <div className="flex justify-between items-start gap-4 pt-2 border-t border-slate-50">
//                     <div>
//                       <p className="text-[11px] text-slate-450 font-semibold uppercase">VAT Account</p>
//                       <p className="text-sm font-semibold text-slate-800 mt-0.5">{config.vat_account_name || "—"}</p>
//                     </div>
//                     <span className="font-mono text-xs text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
//                       {config.vat_account_id || "—"}
//                     </span>
//                   </div>
//                 </div>
//               </div>

//               {/* Rates Card */}
//               <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm space-y-4">
//                 <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wider border-b border-slate-50 pb-2">
//                   <TrendingUp size={14} className="text-emerald-500" />
//                   Payment Methods & Rates
//                 </h3>
                
//                 <div className="grid grid-cols-1 gap-4">
//                   {/* Gateway */}
//                   <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-2">
//                     <div className="flex justify-between items-center">
//                       <span className="text-xs font-bold text-slate-700">Gateway</span>
//                       <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${config.journal_gateway_enabled ? 'bg-green-50 text-green-700' : 'bg-slate-200 text-slate-550'}`}>
//                         {config.journal_gateway_enabled ? "journal automation enabled" : "journal automation disabled"}
//                       </span>
//                     </div>
//                     <div className="grid grid-cols-2 gap-4 text-xs">
//                       <div>
//                         <span className="text-slate-400">Charge Rate:</span>
//                         <span className="font-semibold text-slate-700 ml-1.5">{Number(config.gateway_charge_rate || 0).toFixed(2)}%</span>
//                       </div>
//                       <div>
//                         <span className="text-slate-400">VAT Rate:</span>
//                         <span className="font-semibold text-slate-700 ml-1.5">{Number(config.gateway_vat_rate || 0).toFixed(2)}%</span>
//                       </div>
//                     </div>
//                   </div>

//                   {/* Paylink */}
//                   <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-2">
//                     <div className="flex justify-between items-center">
//                       <span className="text-xs font-bold text-slate-700">Paylink</span>
//                       <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${config.journal_paylink_enabled ? 'bg-green-50 text-green-700' : 'bg-slate-200 text-slate-550'}`}>
//                         {config.journal_paylink_enabled ? "journal automation enabled" : "journal automation disabled"}
//                       </span>
//                     </div>
//                     <div className="grid grid-cols-2 gap-4 text-xs">
//                       <div>
//                         <span className="text-slate-400">Charge Rate:</span>
//                         <span className="font-semibold text-slate-700 ml-1.5">{Number(config.paylink_charge_rate || 0).toFixed(2)}%</span>
//                       </div>
//                       <div>
//                         <span className="text-slate-400">VAT Rate:</span>
//                         <span className="font-semibold text-slate-700 ml-1.5">{Number(config.paylink_vat_rate || 0).toFixed(2)}%</span>
//                       </div>
//                     </div>
//                   </div>

//                   {/* COD */}
//                   <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-2">
//                     <div className="flex justify-between items-center">
//                       <span className="text-xs font-bold text-slate-700">Cash on Delivery (COD)</span>
//                       <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${config.journal_cod_enabled ? 'bg-green-50 text-green-700' : 'bg-slate-200 text-slate-550'}`}>
//                         {config.journal_cod_enabled ? "journal automation enabled" : "journal automation disabled"}
//                       </span>
//                     </div>
//                     <div className="grid grid-cols-2 gap-4 text-xs">
//                       <div>
//                         <span className="text-slate-400">Charge Rate:</span>
//                         <span className="font-semibold text-slate-700 ml-1.5">{Number(config.cod_charge_rate || 0).toFixed(2)}%</span>
//                       </div>
//                       <div>
//                         <span className="text-slate-400">VAT Rate:</span>
//                         <span className="font-semibold text-slate-700 ml-1.5">{Number(config.cod_vat_rate || 0).toFixed(2)}%</span>
//                       </div>
//                     </div>
//                   </div>
//                 </div>
//               </div>

//               {/* Metadata */}
//               {config.updated_at && (
//                 <div className="flex items-center gap-2 text-xs text-slate-400 px-2 bg-slate-50/50 py-2.5 rounded-xl border border-slate-100">
//                   <Calendar size={14} />
//                   <span>Last updated on {new Date(config.updated_at).toLocaleString()}</span>
//                 </div>
//               )}

//             </div>
//           ) : (
//             <div className="h-64 flex flex-col items-center justify-center text-slate-400">
//               <Info size={28} />
//               <p className="text-xs mt-2 font-medium">No configuration data available.</p>
//             </div>
//           )}
//         </div>

//         {/* Footer */}
//         <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
//           <button 
//             onClick={onClose}
//             className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-all"
//           >
//             Close Details
//           </button>
//         </div>

//       </div>
//     </div>
//   );
// }

// export default JournalDetails;
