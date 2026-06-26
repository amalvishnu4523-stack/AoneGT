import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, Sun, Moon, LogOut, Search, Menu } from "lucide-react";
import { logout } from "../../services/authService";
import { getDisplayName } from "../../utils/getDisplayName";
import { getUserRole } from "../../utils/getUserRole";

function Header({ toggleSidebar }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [pageTitle, setPageTitle] = useState("Dashboard");
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [displayName, setDisplayName] = useState({ name: "User", role: "Employee" });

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

    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (user) {
      setDisplayName({
        name: getDisplayName(user),
        role: getUserRole(user),
      });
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
    <header className="h-full flex items-center px-4 sm:px-6 justify-between" style={{ background: "#ffffff" }}>

      {/* Left: Page Title */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {/* Hamburger Menu (Mobile Only) */}
        {toggleSidebar && (
          <button
            onClick={toggleSidebar}
            className="lg:hidden p-1.5 sm:p-2 -ml-1 sm:-ml-2 sm:mr-1 flex-shrink-0 rounded-xl text-[#6b8c6b] hover:bg-[#e8f5e8] transition-colors"
          >
            <Menu size={20} />
          </button>
        )}
        <div
          className="hidden sm:block w-1 h-6 rounded-full flex-shrink-0"
          style={{ background: "linear-gradient(to bottom, #2db465, #fd883b)" }}
        />
        <h1 className="text-base sm:text-lg font-bold tracking-tight truncate" style={{
          background: "linear-gradient(to right, #2db465, #fd883b)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}>
          {pageTitle}
        </h1>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">

        {/* Dark Mode Toggle */}
        <button
          onClick={toggleDarkMode}
          className="w-9 h-9 flex items-center justify-center rounded-xl transition-all duration-200"
          style={{ background: "#f0f4f0", color: "#6b8c6b" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "#e8f5e8";
            e.currentTarget.style.color = "#2db465";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "#f0f4f0";
            e.currentTarget.style.color = "#6b8c6b";
          }}
          title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {/* Notifications */}
        <button
          className="relative w-9 h-9 flex items-center justify-center rounded-xl transition-all duration-200"
          style={{ background: "#f0f4f0", color: "#6b8c6b" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "#e8f5e8";
            e.currentTarget.style.color = "#2db465";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "#f0f4f0";
            e.currentTarget.style.color = "#6b8c6b";
          }}
        >
          <Bell size={17} />
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
            style={{ background: "#fd883b" }}
          />
        </button>

        {/* Divider */}
        <div className="hidden sm:block w-px h-7 mx-1 sm:mx-2" style={{ background: "#e0eae0" }} />

        {/* User Avatar + Info */}
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-white text-sm shadow-sm"
            style={{ background: "linear-gradient(135deg, #2db465, #1a9c52)" }}
          >
            {displayName.name?.charAt(0)?.toUpperCase() || "U"}
          </div>
          <div className="hidden sm:block text-right">
            <p className="text-sm font-semibold leading-tight" style={{ color: "#1a2e1a" }}>
              {displayName.name}
            </p>
            <p className="text-[11px]" style={{ color: "#8faa8f" }}>
              {displayName.role}
            </p>
          </div>
        </div>

        {/* Divider */}
        <div className="hidden sm:block w-px h-7 mx-1 sm:mx-2" style={{ background: "#e0eae0" }} />

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-all duration-200"
          style={{ background: "#fff0f0", color: "#e05252", border: "1px solid #fddcdc" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "#ffe4e4";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "#fff0f0";
          }}
        >
          <LogOut size={15} />
          <span className="hidden sm:inline">Log Out</span>
        </button>

      </div>
    </header>
  );
}

export default Header;