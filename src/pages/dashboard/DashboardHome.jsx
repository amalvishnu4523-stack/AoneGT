import React, { useEffect, useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  ShoppingBag,
  Clock,
  Users,
  RefreshCw,
  ChevronRight,
} from "lucide-react";

import SalesPerformanceChart from "../../components/charts/SalesChart";
import { getDashboardSummary } from "../../services/dashboardService";

export default function Dashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const data = await getDashboardSummary();
        setDashboardData(data);
      } catch (error) {
        console.error("Dashboard API Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const getTrendIcon = (trend) => {
    switch (trend) {
      case "up":
        return <TrendingUp className="w-3 h-3" />;
      case "down":
        return <TrendingDown className="w-3 h-3" />;
      default:
        return <Minus className="w-3 h-3" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <div className="text-slate-500 text-lg">
          Loading Dashboard...
        </div>
      </div>
    );
  }

  const stats = [
    {
      title: "Total Orders Today",
      value: dashboardData?.total_orders_today ?? 0,
      change: `${dashboardData?.order_growth ?? 0}%`,
      icon: ShoppingBag,
      trend: dashboardData?.order_growth >= 0 ? "up" : "down",
    },
    {
      title: "Pending Orders",
      value: dashboardData?.pending_orders ?? 0,
      change: `${dashboardData?.pending_growth ?? 0}%`,
      icon: Clock,
      trend: dashboardData?.pending_growth >= 0 ? "up" : "down",
    },
    {
      title: "Active Customers",
      value: dashboardData?.active_customers ?? 0,
      change: `${dashboardData?.customer_growth ?? 0}%`,
      icon: Users,
      trend: dashboardData?.customer_growth >= 0 ? "up" : "down",
    },
    {
      title: "Return Requests",
      value: dashboardData?.return_requests ?? 0,
      change: "Live",
      icon: RefreshCw,
      trend: "stable",
    },
  ];

  return (
    <div className="min-h-screen ">

      <div className="p-6 lg:p-8 space-y-8">

        {/* HEADER */}
      

        {/* MAIN STATS */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="border border-slate-300 rounded-xl p-5 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 cursor-pointer"
              >
                <div className="flex items-start justify-between mb-3">
                  <Icon className="w-5 h-5 text-black" />

                  <div className="flex items-center gap-1 text-xs text-slate-500">
                    {getTrendIcon(item.trend)}
                    <span>{item.change}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-500 mb-1">
                  {item.title}
                </p>

                <h3 className="text-2xl font-semibold text-black">
                  {item.value}
                </h3>
              </div>
            );
          })}
        </div>

        {/* DETAILED METRICS */}
        <div className="border border-slate-300 rounded-xl p-6 hover:shadow-md transition">
          <h2 className="text-sm font-semibold text-black mb-4">
            Detailed Metrics
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

            {[
              { label: "Orders Delivered", value: dashboardData?.orders_delivered },
              { label: "Orders Cancelled", value: dashboardData?.orders_cancelled },
              { label: "Order Growth", value: `${dashboardData?.order_growth ?? 0}%` },
              { label: "Pending Growth", value: `${dashboardData?.pending_growth ?? 0}%` },
              { label: "Customer Growth", value: `${dashboardData?.customer_growth ?? 0}%` },
            ].map((item) => (
              <div
                key={item.label}
                className="border border-slate-300 rounded-lg p-4 transition-all duration-300 hover:shadow-md hover:-translate-y-1 cursor-pointer"
              >
                <p className="text-xs text-slate-500">
                  {item.label}
                </p>
                <p className="text-xl font-semibold text-black mt-1">
                  {item.value}
                </p>
              </div>
            ))}

          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div className="flex flex-col sm:flex-row gap-4">

          {["Manage Orders", "Process Returns", "Customer Support"].map(
            (item) => (
              <button
                key={item}
                className="flex-1 border border-slate-200 rounded-xl p-4 flex items-center justify-between transition-all duration-300 hover:shadow-md hover:-translate-y-1 cursor-pointer"
              >
                <span className="text-black font-medium">{item}</span>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>
            )
          )}

        </div>

        {/* CHART */}
        <div className="border border-slate-200 rounded-xl p-5 hover:shadow-md transition">
          <SalesPerformanceChart />
        </div>

      </div>
    </div>
  );
}