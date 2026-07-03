import React from "react";
import { useNavigate } from "react-router-dom";
import { ShieldAlert, ArrowLeft, Home } from "lucide-react"; 

function PermissionDenied() {
  const navigate = useNavigate(); 

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 relative overflow-hidden font-['Inter']">
      
      {/* Dynamic Glowing Blob Backgrounds */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full bg-gradient-to-tr from-red-300/30 to-orange-300/20 blur-3xl -z-10 animate-pulse duration-[6000ms]" />
      <div className="absolute bottom-1/4 left-1/3 w-60 h-60 rounded-full bg-gradient-to-br from-amber-200/20 to-rose-200/10 blur-3xl -z-10 animate-pulse duration-[8000ms]" />

      {/* Glassmorphic Card Container */}
      <div className="w-full max-w-md bg-white/70 backdrop-blur-xl border border-white/60 rounded-3xl p-8 shadow-[0_20px_50px_rgba(0,0,0,0.05)] text-center transition-all duration-300 hover:shadow-[0_25px_60px_rgba(0,0,0,0.08)]">
        
        {/* Glowing Shield Icon */}
        <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-red-50 to-rose-100 flex items-center justify-center shadow-inner relative group mb-6 overflow-hidden">
          <div className="absolute inset-0 bg-red-100/50 scale-0 group-hover:scale-100 transition-transform duration-300 rounded-2xl" />
          <ShieldAlert size={38} className="text-red-500 relative z-10 transition-transform duration-300 group-hover:scale-110" />
        </div>

        {/* Heading & Text */}
        <h2 className="text-2xl font-bold tracking-tight text-slate-800 mb-3">
          Access Denied
        </h2>
        <p className="text-sm leading-relaxed text-slate-500 mb-8 max-w-sm mx-auto">
          You do not have the required permissions to view this page. If you believe this is an error, please reach out to your administrator.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
          <button
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-700 text-sm font-semibold rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all duration-200 shadow-sm active:scale-[0.98]"
          >
            <ArrowLeft size={16} />
            Go Back
          </button>
          
          <button
            onClick={() => navigate("/")}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-[0_4px_15px_rgba(239,68,68,0.2)] hover:shadow-[0_6px_20px_rgba(239,68,68,0.25)] active:scale-[0.98]"
          >
            <Home size={16} />
            Go Home
          </button>
        </div>

      </div>

      {/* Footer Branding hint */}
      <p className="text-[11px] text-slate-400 mt-6 font-medium tracking-wide uppercase">
        Security System
      </p>

    </div>
  );
}

export default PermissionDenied;
