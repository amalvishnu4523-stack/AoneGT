import { createContext, useContext, useState } from "react";

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  const [company, setCompany] = useState({
    name: "AoneGT",
    logo: "",
  });

  const [sidebarCollapsed, setSidebarCollapsed] =
    useState(false);

  const [theme, setTheme] = useState("light");

  const value = {
    user,
    setUser,

    company,
    setCompany,

    sidebarCollapsed,
    setSidebarCollapsed,

    theme,
    setTheme,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);