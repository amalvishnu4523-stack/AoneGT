import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, Sun, Moon, LogOut } from "lucide-react";
import { logout } from "../../services/authService";

function Header() {
  const location = useLocation();
  const navigate = useNavigate();

  const [pageTitle, setPageTitle] = useState("Dashboard");
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const path = location.pathname;

    if (path === "/" || path === "/dashboard") {
      setPageTitle("Home Dashboard");
    } else {
      const cleanPath = path.substring(1).replace(/-/g, " ");
      const formattedTitle =
        cleanPath.charAt(0).toUpperCase() +
        cleanPath.slice(1).toLowerCase();

      setPageTitle(formattedTitle || "Dashboard");
    }
  }, [location.pathname]);

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => !prev);

    if (!isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout API Error:", error);
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");

      navigate("/login", { replace: true });
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200 dark:bg-slate-900 dark:border-slate-800 transition-colors duration-200 h-full">
      <div className="flex items-center justify-between px-8 py-3">
        {/* Page Title */}
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">
            {pageTitle}
          </h1>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-6">
          {/* Dark Mode */}
          <button
            onClick={toggleDarkMode}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          {/* Notifications */}
          <button className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 rounded-lg transition">
            <Bell size={20} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full" />
          </button>

          {/* Divider */}
          <div className="w-px h-8 bg-slate-200 dark:bg-slate-700" />

          {/* User Info */}
          <div className="text-right">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Sarah Johnson
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Administrator
            </p>
          </div>

          {/* Divider */}
          <div className="w-px h-8 bg-slate-200 dark:bg-slate-700" />

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30 rounded-lg transition"
          >
            <LogOut size={18} />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default Header;