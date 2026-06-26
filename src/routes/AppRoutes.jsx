import { Routes, Route, Navigate } from "react-router-dom";

import AuthLayout from "../layouts/AuthLayout";
import DashboardLayout from "../layouts/dashboardlayout/DashboardLayout";

import Login from "../pages/auth/Login";
import Dashboard from "../pages/dashboard/DashboardHome";
import OrderManagement from "../pages/orders/OrderManagement";

import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";
import CustomerManagement from "../pages/customer/CustomerManagement";
import ReturnManagement from "../pages/return/ReturnManagement";
import CmsManagement from "../pages/cms/CmsManagement";
import UserManagement from "../pages/UserManagement/UserManagement";
import ReportManagement from "../pages/report/ReportManagement";
import TransactionManagement from "../pages/Transaction/TransactionManagement";
import DeliveryzonesManagement from "../pages/DeliveryZones/DeliveryzonesManagement";
import SupercoinsManagement from "../pages/supercoins/SupercoinsManagement";

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
        </Route>
      </Route>

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route
            path="/ordermanagement"
            element={<OrderManagement />}
          />

           <Route
            path="/customermanagement"
            element={<CustomerManagement/>}
          />

          
           <Route
            path="/returnmanagement"
            element={<ReturnManagement/>}
          />

            <Route
            path="/cms-management"
            element={<CmsManagement/>}
          />

             <Route
            path="/user-management"
            element={<UserManagement/>}
          />


              <Route path="/reportsManagement" element={<ReportManagement/>} />
              <Route path="/transactions"     element={<TransactionManagement/>} />
              <Route path="/delivery-zones"         element={<DeliveryzonesManagement/>} />
              <Route path="/deliveryzonesManagement" element={<DeliveryzonesManagement/>} />
              <Route path="/supercoinsManagement"    element={<SupercoinsManagement/>} />
        </Route>

        
      </Route>

      {/* 404 / Invalid Route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default AppRoutes;