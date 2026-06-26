import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";

function DashboardLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="h-screen flex overflow-hidden relative" style={{ background: "#f0f4f0" }}>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"} flex-shrink-0 shadow-xl lg:shadow-none`}
        style={{ background: "#ffffff" }}
      >
        <Sidebar />
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Header */}
        <header className="flex-shrink-0 h-16 z-30" style={{ background: "#ffffff", borderBottom: "1px solid #e8f0e8" }}>
          <Header toggleSidebar={() => setIsSidebarOpen(true)} />
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto" style={{ background: "#f0f4f0" }}>
          <Outlet />
        </main>

      </div>
    </div>
  );
}

export default DashboardLayout;