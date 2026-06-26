import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  ShoppingBag,
  Clock,
  Users,
  RefreshCw,
  ChevronRight,
  Zap,
  BarChart2,
  ArrowUpRight,
} from "lucide-react";

import SalesPerformanceChart from "../../components/charts/SalesChart";
import { getDashboardSummary } from "../../services/dashboardService";
import useDashboardSocket from "../../services/socketService/useDashboardSocket";

export default function Dashboard() {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  // ── Fetch dashboard summary from API ────────────────────────────────────────
  const fetchDashboard = useCallback(async () => {
    try {
      const data = await getDashboardSummary();
      setDashboardData(data);
    } catch (error) {
      console.error("Dashboard API Error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // ── On mount: initial load ──────────────────────────────────────────────────
  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // ── WebSocket: re-fetch when backend signals stale data ────────────────────
  // The backend sends a `refresh` array with every event (e.g. ["dashboard.summary"]).
  // We use that as the canonical signal — no manual +1 math.
  const handleSocketMessage = useCallback((data) => {
    console.log("Realtime:", data);

    const refresh = data.refresh ?? [];

    if (refresh.includes("dashboard.summary")) {
      console.log(`[WS] ${data.event} → re-fetching dashboard summary`);
      fetchDashboard();
    }
  }, [fetchDashboard]);

  useDashboardSocket(handleSocketMessage);


  const getTrendIcon = (trend) => {
    switch (trend) {
      case "up":
        return <TrendingUp className="w-3.5 h-3.5" />;
      case "down":
        return <TrendingDown className="w-3.5 h-3.5" />;
      default:
        return <Minus className="w-3.5 h-3.5" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <div className="flex flex-col items-center gap-4">
          <div
            className="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
            style={{ borderColor: "#2db465", borderTopColor: "transparent" }}
          />
          <p className="text-slate-500 text-sm font-medium">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  const stats = [
    {
      title: "Total Orders Today",
      value: dashboardData?.total_orders_today ?? 0,
      change: `${dashboardData?.order_growth?.change ?? 0}%`,
      icon: ShoppingBag,
      trend: dashboardData?.order_growth?.trend ?? "up",
      gradient: "from-[#2db465] to-[#2ecc71]",
      iconBg: "bg-[#2db465]/15",
      iconColor: "#2db465",
      trendUp: dashboardData?.order_growth?.trend === "up" || (dashboardData?.order_growth?.change >= 0),
      cardBg: "bg-[#f0fdf4]",
    },
    {
      title: "Pending Orders",
      value: dashboardData?.pending_orders ?? 0,
      change: `${dashboardData?.pending_growth?.change ?? 0}%`,
      icon: Clock,
      trend: dashboardData?.pending_growth?.trend ?? "up",
      gradient: "from-[#2db465] to-[#2ecc71]",
      iconBg: "bg-[#f59e0b]/15",
      iconColor: "#f59e0b",
      trendUp: dashboardData?.pending_growth?.trend === "up" || (dashboardData?.pending_growth?.change >= 0),
      cardBg: "bg-[#fee2e2]",
    },
    {
      title: "Active Customers",
      value: dashboardData?.active_customers ?? 0,
      change: `${dashboardData?.customer_growth?.change ?? 0}%`,
      icon: Users,
      trend: dashboardData?.customer_growth?.trend ?? "up",
      gradient: "from-[#2ecc71] to-[#27ae60]",
      iconBg: "bg-[#3b82f6]/15",
      iconColor: "#3b82f6",
      trendUp: dashboardData?.customer_growth?.trend === "up" || (dashboardData?.customer_growth?.change >= 0),
      cardBg: "bg-[#e0f2fe]",
    },
    {
      title: "Return Requests",
      value: dashboardData?.return_requests ?? 0,
      change: "Live",
      icon: RefreshCw,
      trend: "stable",
      gradient: "from-[#2ecc71] to-[#2db465]",
      iconBg: "bg-[#8b5cf6]/15",
      iconColor: "#8b5cf6",
      trendUp: null,
      cardBg: "bg-[#f3e8ff]",
    },
  ];

  const quickActions = [
    {
      label: "Manage Orders",
      icon: ShoppingBag,
      color: "#2db465",
      bg: "bg-[#2db465]/10",
      border: "border-[#2db465]/30",
      hover: "hover:bg-[#2db465]/20 hover:border-[#2db465]/60",
      path: "/ordermanagement",
    },
    {
      label: "Process Returns",
      icon: RefreshCw,
      color: "#2db465",
      bg: "bg-[#2db465]/10",
      border: "border-[#2db465]/30",
      hover: "hover:bg-[#2db465]/20 hover:border-[#2db465]/60",
      path: "/returnmanagement",
    },
    {
      label: "Manage Customers",
      icon: Users,
      color: "#2ecc71",
      bg: "bg-[#2ecc71]/10",
      border: "border-[#2ecc71]/30",
      hover: "hover:bg-[#2ecc71]/20 hover:border-[#2ecc71]/60",
      path: "/customermanagement",
    },
  ];

  const formatGrowth = (growthObj, suffix) => {
    if (!growthObj) {
      return (
        <div className="flex flex-col gap-1.5 mt-1">
          <div className="flex items-baseline gap-1.5">
            <span className="text-slate-400 text-lg">➖</span>
            <span className="text-slate-800">0</span>
            <span className="text-sm font-semibold text-slate-500">{suffix}</span>
          </div>
        </div>
      );
    }

    const { current, previous, change, trend } = growthObj;
    const absChange = Math.abs(change || 0);

    let mainDisplay = null;
    if (trend === 'up' || change > 0) {
      mainDisplay = (
        <div className="flex items-baseline gap-1.5">
          <span className="text-emerald-500 text-lg">▲</span>
          <span className="text-emerald-600">+{absChange}</span>
          <span className="text-[13px] font-semibold text-slate-500 uppercase tracking-wide">{suffix}</span>
        </div>
      );
    } else if (trend === 'down' || change < 0) {
      mainDisplay = (
        <div className="flex items-baseline gap-1.5">
          <span className="text-rose-500 text-lg">▼</span>
          <span className="text-rose-600">-{absChange}</span>
          <span className="text-[13px] font-semibold text-slate-500 uppercase tracking-wide">{suffix}</span>
        </div>
      );
    } else {
      mainDisplay = (
        <div className="flex items-baseline gap-1.5">
          <span className="text-slate-400 text-lg">➖</span>
          <span className="text-slate-800">0</span>
          <span className="text-[13px] font-semibold text-slate-500 uppercase tracking-wide">{suffix}</span>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-1.5">
        {mainDisplay}
        <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400/90 uppercase tracking-wider">
          <span>Cur: <span className="text-slate-600">{current ?? 0}</span></span>
          <span className="w-1 h-1 rounded-full bg-slate-300"></span>
          <span>Prev: <span className="text-slate-600">{previous ?? 0}</span></span>
        </div>
      </div>
    );
  };

  const detailedMetrics = [
    {
      label: "Orders Delivered",
      value: dashboardData?.orders_delivered,
      accent: "#2db465",
      cardBg: "bg-[#ccfbf1]", // teal-100
    },
    {
      label: "Orders Cancelled",
      value: dashboardData?.orders_cancelled,
      accent: "#2db465",
      cardBg: "bg-[#fee2e2]", // red-100
    },
    {
      label: "Order Growth",
      value: formatGrowth(dashboardData?.order_growth, 'Orders'),
      accent: "#2ecc71",
      cardBg: "bg-[#ffedd5]", // orange-100
    },
    {
      label: "Pending Growth",
      value: formatGrowth(dashboardData?.pending_growth, 'Orders'),
      accent: "#2db465",
      cardBg: "bg-[#dbeafe]", // blue-100
    },
    {
      label: "Customer Growth",
      value: formatGrowth(dashboardData?.customer_growth, 'Customers'),
      accent: "#2db465",
      cardBg: "bg-[#fae8ff]", // fuchsia-100
    },
  ];

  return (
    <div className="min-h-screen" style={{ background: "#f0f4f0" }}>
      <div className="p-6 lg:p-8 space-y-7">


        {/* STAT CARDS */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="group bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 cursor-pointer relative overflow-hidden"
              >

                {/* top accent bar */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1 rounded-t-2xl bg-gradient-to-r ${item.gradient}`}
                />

                <div className="flex items-start justify-between mb-4 mt-1">
                  <div
                    className={`${item.iconBg} p-2.5 rounded-xl transition-transform duration-300 group-hover:scale-110`}
                  >
                    <Icon className="w-5 h-5" style={{ color: item.iconColor }} />
                  </div>

                  <div
                    className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${item.trendUp === null
                      ? "bg-slate-100 text-slate-500"
                      : item.trendUp
                        ? "bg-[#2db465]/10 text-[#2db465]"
                        : "bg-red-50 text-red-500"
                      }`}
                  >
                    {getTrendIcon(item.trend)}
                    <span>{item.change}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-400 font-medium mb-1 uppercase tracking-wide">
                  {item.title}
                </p>
                <h3 className="text-3xl font-bold text-slate-800">{item.value}</h3>
              </div>
            );
          })}
        </div>

        {/* DETAILED METRICS */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div
                className="w-1 h-5 rounded-full"
                style={{ background: "linear-gradient(to bottom, #2db465, #2ecc71)" }}
              />
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide">
                Detailed Metrics
              </h2>
            </div>
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Zap className="w-3 h-3" style={{ color: "#2db465" }} />
              Updated just now
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {detailedMetrics.map((item) => (
              <div
                key={item.label}
                className={`group relative rounded-xl p-4 border border-transparent ${item.cardBg || 'bg-slate-50'} hover:shadow-lg hover:shadow-slate-300/50 transition-all duration-300 hover:-translate-y-1 hover:scale-[1.03] hover:brightness-[0.98] cursor-pointer overflow-hidden`}
              >
                <p className="text-[11px] text-slate-500 uppercase tracking-wider font-bold mb-2">
                  {item.label}
                </p>
                <div
                  className="text-2xl font-bold text-slate-800"
                >
                  {item.value}
                </div>
                <ArrowUpRight
                  className="w-3.5 h-3.5 absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ color: item.accent }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div
              className="w-1 h-5 rounded-full"
              style={{ background: "linear-gradient(to bottom, #2ecc71, #2db465)" }}
            />
            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide">
              Quick Actions
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.label}
                  onClick={() => action.path && navigate(action.path)}
                  className={`flex-1 ${action.bg} border ${action.border} ${action.hover} rounded-xl p-4 flex items-center justify-between transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 cursor-pointer group`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="p-2 rounded-lg bg-white/70 shadow-sm group-hover:scale-110 transition-transform"
                    >
                      <Icon className="w-4 h-4" style={{ color: action.color }} />
                    </div>
                    <span className="font-semibold text-slate-700 text-sm">{action.label}</span>
                  </div>
                  <ChevronRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-1"
                    style={{ color: action.color }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* CHART */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <div
              className="w-1 h-5 rounded-full"
              style={{ background: "linear-gradient(to bottom, #2ecc71, #2db465)" }}
            />
            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide">
              Sales Performance
            </h2>
          </div>
          <SalesPerformanceChart />
        </div>

      </div>
    </div>
  );
}