import React from "react";
import { Outlet } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";

function DashboardLayout() {
  return (
    <div className="h-screen flex overflow-hidden">
      
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white">
        <Sidebar />
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col">

        {/* Header */}
        <header className="h-16 border-b bg-white shadow-sm">
          <Header />
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-100">
          <Outlet />
        </main>

      </div>
    </div>
  );
}

export default DashboardLayout;