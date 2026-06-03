import React from "react";
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  Settings,
  FileText,
} from "lucide-react";

function Sidebar() {
  const menuItems = [
    {
      name: "Dashboard",
      icon: <LayoutDashboard size={20} />,
    },
    {
      name: "Orders",
      icon: <ShoppingCart size={20} />,
    },
    {
      name: "Customers",
      icon: <Users size={20} />,
    },
    {
      name: "Reports",
      icon: <FileText size={20} />,
    },
    {
      name: "Settings",
      icon: <Settings size={20} />,
    },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-white h-screen fixed left-0 top-0">
      <div className="p-6 border-b border-slate-700">
        <h1 className="text-2xl font-bold">AoneGT</h1>
        <p className="text-sm text-slate-400">
          Enterprise Control
        </p>
      </div>

      <nav className="mt-6">
        {menuItems.map((item) => (
          <button
            key={item.name}
            className="w-full flex items-center gap-3 px-6 py-3 hover:bg-slate-800 transition"
          >
            {item.icon}
            <span>{item.name}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;