import { Routes, Route } from "react-router-dom";
import AuthLayout from "../layouts/AuthLayout";
import DashboardLayout from "../layouts/dashboardlayout/DashboardLayout";
import Login from "../pages/auth/Login";
import Dashboard from "../pages/dashboard/DashboardHome";
import ProtectedRoute from "./ProtectedRoute";
import OrderManagement from "../pages/orders/OrderManagement";


function AppRoutes() {
  return (
  <Routes>

  {/* Auth Pages */}
  <Route element={<AuthLayout />}>
    <Route path="/login" element={<Login />} />
  </Route>

  {/* Protected Dashboard Pages */}
  <Route element={<ProtectedRoute/>}>
    <Route element={<DashboardLayout />}>
      <Route path="/" element={<Dashboard />} />
      <Route path="/ordermanagement" element={<OrderManagement/>} />

    </Route>
  </Route>

</Routes>
  );
}

export default AppRoutes;