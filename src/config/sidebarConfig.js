import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  FileText,
  Settings,
} from "lucide-react";

export const sidebarConfig = [
  {
    name: "Dashboard",
    icon: LayoutDashboard,
    path: "/",
  },
  {
    name: "Orders",
    icon: ShoppingCart,
    path: "/ordermanagement",
  },
  {
    name: "Customers",
    icon: Users,
    path: "/customers",
  },
  {
    name: "Reports",
    icon: FileText,
    path: "/reports",
  },
  {
    name: "Settings",
    icon: Settings,
    path: "/settings",
  },
];