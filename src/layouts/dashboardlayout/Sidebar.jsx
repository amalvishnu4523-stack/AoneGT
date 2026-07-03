import React from "react";
import { NavLink } from "react-router-dom";
import { sidebarConfig } from "../../config/sidebarConfig";
import logo from "../../assets/aone-gt-logo.png";
import { useAuth } from "../../context/AuthContext";

const ROUTE_PERMISSION_MAP = {
  "/": { module: "dashboard", action: "view" },
  "/ordermanagement": { module: "orders", action: "view" },
  "/collect-cash": { module: "orders", action: "view" },
  "/customermanagement": { module: "customers", action: "view" },
  "/returnmanagement": { module: "returns", action: "view" },
  "/cms-management": { module: "cms", action: "view" },
  "/user-management": { module: "users", action: "view" },
  "/reportsManagement": { module: "reports", action: "view" },
  "/transactions": { module: "transactions", action: "view" },
  "/delivery-zones": { module: "delivery-zones", action: "view" },
  "/supercoinsManagement": { module: "super-coins", action: "view" },
  "/journal-config": { module: "journal", action: "view" }
};

function Sidebar() {
  const { hasPermission } = useAuth();

  const filteredConfig = sidebarConfig.filter((item) => {
    const check = ROUTE_PERMISSION_MAP[item.path];
    if (check) {
      return hasPermission(check.module, check.action);
    }
    return true;
  });

  return (
    <aside
      className="w-64 h-screen fixed left-0 top-0 flex flex-col overflow-hidden"
      style={{ background: "#ffffff" }}
    >
      {/* ── Logo Header ── */}
      <div
        className="flex-shrink-0 h-16 mb-[20px] px-5 flex items-center justify-center"
        style={{
          background: "#ffffff",
          borderBottom: "3px solid #2db465",
        }}
      >
        <img
          src={logo}
          alt="AoneGT Logo"
          className="h-11 w-auto object-contain"
        />
      </div>



      {/* ── Navigation Links ── */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
        {filteredConfig.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.path === "/"}
              className="block"
            >
              {({ isActive }) => (
                <div
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 cursor-pointer group"
                  style={
                    isActive
                      ? {
                        background: "#eaf7ef",
                        borderLeft: "3px solid #2db465",
                      }
                      : {
                        background: "transparent",
                        borderLeft: "3px solid transparent",
                      }
                  }
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = "#f2fbf6";
                      e.currentTarget.style.borderLeft = "3px solid #a8dfc0";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = "transparent";
                      e.currentTarget.style.borderLeft = "3px solid transparent";
                    }
                  }}
                >
                  {/* Icon chip — light mint bg like in image */}
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200"
                    style={
                      isActive
                        ? { background: "#c8f0d8" }
                        : { background: "#e4f5ec" }
                    }
                  >
                    <Icon
                      size={16}
                      style={{ color: isActive ? "#1a6b3a" : "#2db465" }}
                    />
                  </div>

                  {/* Label */}
                  <span
                    className="text-sm font-semibold flex-1 transition-colors duration-200"
                    style={{
                      color: isActive ? "#1a4d2e" : "#4a5568",
                    }}
                  >
                    {item.name}
                  </span>

                  {/* Active chevron */}
                  {isActive && (
                    <svg width="14" height="14" viewBox="0 0 12 12" fill="none">
                      <path
                        d="M4.5 2.5L7.5 6L4.5 9.5"
                        stroke="#2db465"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>
              )}
            </NavLink>
          );
        })}
      </nav>


    </aside>
  );
}

export default Sidebar;