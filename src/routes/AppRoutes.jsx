import { Routes, Route, Navigate } from "react-router-dom";

import AuthLayout from "../layouts/AuthLayout";
import DashboardLayout from "../layouts/dashboardlayout/DashboardLayout";

import Login from "../pages/auth/Login";
import Dashboard from "../pages/dashboard/DashboardHome";
import OrderManagement from "../pages/orders/OrderManagement";
import CollectCashManagement from "../pages/orders/CollectCashManagement";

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
import PermissionGate from "../components/PermissionGate";
import JournalConfig from "../pages/Journal/JournalConfig";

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
          <Route path="/" element={<PermissionGate module="dashboard"><Dashboard /></PermissionGate>} />
          <Route
            path="/ordermanagement"
            element={<PermissionGate module="orders"><OrderManagement /></PermissionGate>}
          />
          <Route
            path="/collect-cash"
            element={<PermissionGate module="orders"><CollectCashManagement /></PermissionGate>}
          />

           <Route
            path="/customermanagement"
            element={<PermissionGate module="customers"><CustomerManagement /></PermissionGate>}
          />

          
           <Route
            path="/returnmanagement"
            element={<PermissionGate module="returns"><ReturnManagement /></PermissionGate>}
          />

            <Route
            path="/cms-management"
            element={<PermissionGate module="cms"><CmsManagement /></PermissionGate>}
          />

             <Route
            path="/user-management"
            element={<PermissionGate module="users"><UserManagement /></PermissionGate>}
          />


              <Route path="/reportsManagement" element={<PermissionGate module="reports"><ReportManagement /></PermissionGate>} />
              <Route path="/transactions"     element={<PermissionGate module="transactions"><TransactionManagement /></PermissionGate>} />
              <Route path="/delivery-zones"         element={<PermissionGate module="delivery-zones"><DeliveryzonesManagement /></PermissionGate>} />
              <Route path="/deliveryzonesManagement" element={<PermissionGate module="delivery-zones"><DeliveryzonesManagement /></PermissionGate>} />
              <Route path="/supercoinsManagement"    element={<PermissionGate module="super-coins"><SupercoinsManagement /></PermissionGate>} />
              <Route path="/journal-config"          element={<PermissionGate module="journal"><JournalConfig /></PermissionGate>} />
        </Route>

        


      </Route>

      {/* 404 / Invalid Route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default AppRoutes;