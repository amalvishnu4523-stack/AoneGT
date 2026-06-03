import React from "react";
import { Bell, Search, ChevronDown, Settings, LogOut } from "lucide-react";

function Header() {
  return (
     <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
      <div className="flex items-center justify-between px-8 py-3">
        {/* Left Section */}
        <div className="relative w-96">
          <Search 
            size={18} 
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" 
          />
          <input
            type="text"
            placeholder="Search..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-slate-300 transition-all text-sm"
          />
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-6">
          {/* Notification */}
          <button className="relative text-slate-600 hover:text-slate-900 transition">
            <Bell size={20} />
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-rose-500 rounded-full" />
          </button>

          {/* Divider */}
          <div className="w-px h-8 bg-slate-200" />

          {/* User Profile */}
          <div className="flex items-center gap-3 cursor-pointer group">
            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face"
                alt="Profile"
                className="w-9 h-9 rounded-full object-cover"
              />
              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white" />
            </div>
            
            <div className="hidden md:block">
              <h4 className="text-sm font-semibold text-slate-900">Sarah Johnson</h4>
              <p className="text-xs text-slate-500">Administrator</p>
            </div>
            
            <ChevronDown size={16} className="text-slate-400 group-hover:text-slate-600 transition" />
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;