import { createContext, useContext, useState, useEffect } from "react";
import { fetchMe } from "../services/authService";

const AuthContext = createContext();

export const ROLES = {
  ADMIN: "Admin",
  DELIVERY_BOY: "Delivery Boy",
  MANAGER: "Manager",
  STAFF: "Staff",
  SUPPORT: "Support",
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  const [company, setCompany] = useState({
    name: "AoneGT",
    logo: "",
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem("accessToken");
      if (token) {
        try {
          const userData = await fetchMe();
          setUser(userData);
          setIsAuthenticated(true);
        } catch (error) {
          console.error("Failed to fetch user profile", error);
          localStorage.removeItem("accessToken");
          localStorage.removeItem("refreshToken");
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
  };

  const hasRole = (roles) => {
    if (!user || !user.role) return false;
    if (Array.isArray(roles)) {
      return roles.includes(user.role);
    }
    return user.role === roles;
  };

  const hasPermission = (module, action) => {
    if (!user) return false;
    // Admins generally have full access bypass
    if (user.role === 'Admin') return true;

    // Otherwise check nested permissions object returned from /me/ endpoint
    return !!user.permissions?.[module]?.[action];
  };

  const value = {
    user,
    setUser,
    isAuthenticated,
    loading,
    login,
    logout,
    hasRole,
    hasPermission,

    // Keeping existing state for backwards compatibility
    company,
    setCompany,
    sidebarCollapsed,
    setSidebarCollapsed,
    theme,
    setTheme,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

// Backwards compatibility for existing imports in main.jsx
export const AppProvider = AuthProvider;
export const useApp = useAuth;