import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  FileText,
  Settings,
  Undo2,
  Aperture,
  CreditCard,
  Truck,
  Coins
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
    path: "/customermanagement",
  },
  {
    name: "Returns",
    icon: Undo2,
    path: "/returnmanagement",
  },
  {
    name: "Cms",
    icon: Aperture,
    path: "/cms-management",
  },
  {
    name: "Users",
    icon: Users,
    path: "/user-management",
  },
  {
    name: "Reports",
    icon: FileText,
    path: "/reportsManagement",
  },
  {
    name: "Transactions",
    icon: CreditCard,
    path: "/transactions",
  },
  {
    name: "Delivery Zones",
    icon: Truck,
    path: "/delivery-zones",
  },
  {
    name: "Supercoins",
    icon: Coins,
    path: "/supercoinsManagement",
  },


];