import React from "react";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";

import { 
  TrendingUp, TrendingDown, Minus, 
  ShoppingBag, Clock, Users, RefreshCw,
  ChevronRight, Download, MoreVertical,
  Star, AlertCircle, CheckCircle, Package,
  Truck, DollarSign, BarChart3, Activity
} from "lucide-react";
import SalesPerformanceChart from "../../components/charts/SalesChart";

export default function Dashboard() {
  const stats = [
    {
      title: "Total Orders Today",
      value: "1,284",
      change: "+12.5%",
      icon: ShoppingBag,
      trend: "up",
      color: "emerald"
    },
    {
      title: "Orders Pending",
      value: "42",
      change: "-3.2%",
      icon: Clock,
      trend: "down",
      color: "amber"
    },
    {
      title: "Active Customers",
      value: "12,842",
      change: "+5.1%",
      icon: Users,
      trend: "up",
      color: "blue"
    },
    {
      title: "Return Requests",
      value: "18",
      change: "Stable",
      icon: RefreshCw,
      trend: "stable",
      color: "slate"
    },
  ];









  
  const getTrendIcon = (trend) => {
    switch(trend) {
      case 'up': return <TrendingUp className="w-3 h-3" />;
      case 'down': return <TrendingDown className="w-3 h-3" />;
      default: return <Minus className="w-3 h-3" />;
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'Success': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Pending': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Processing': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Shipped': return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Completed': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default: return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div  className="h-full bg-gradient-to-br from-slate-50 via-white to-slate-50">
    

      <div className="p-6 lg:p-8 space-y-8">
        {/* Stats Grid */}
       <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
  {stats.map((item) => {
    const Icon = item.icon;

    return (
      <div
        key={item.title}
        className="bg-white rounded-xl border border-slate-200 p-3 hover:shadow-md transition-all duration-300 group"
      >
        <div className="flex items-start justify-between mb-3">
          <div
            className={`p-2 rounded-lg bg-${item.color}-50 group-hover:scale-105 transition-transform duration-300`}
          >
            <Icon className={`w-5 h-5 text-${item.color}-600`} />
          </div>

          <div
            className={`flex items-center gap-1 text-xs font-semibold ${
              item.trend === "up"
                ? "text-emerald-600"
                : item.trend === "down"
                ? "text-rose-600"
                : "text-slate-600"
            }`}
          >
            {getTrendIcon(item.trend)}
            <span>{item.change}</span>
          </div>
        </div>

        <div>
          <p className="text-xs text-slate-500 font-medium mb-1">
            {item.title}
          </p>

          <h3 className="text-2xl font-bold text-slate-900">
            {item.value}
          </h3>
        </div>
      </div>
    );
  })}
</div>

        {/* Quick Actions - Modern Grid */}
     <div className="flex flex-col sm:flex-row flex-wrap gap-4">
  {["Manage Orders", "Process Returns", "Customer Support"].map((item, idx) => (
    <button
      key={item}
      className="
        w-full
        sm:w-[calc(50%-0.5rem)]
        lg:flex-1
        group
        bg-white
        border
        border-slate-200
        rounded-xl
        p-4
        hover:shadow-md
        transition-all
        duration-300
        flex
        items-center
        justify-between
        hover:border-slate-300
      "
    >
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-slate-100 rounded-lg group-hover:bg-slate-200 transition flex items-center justify-center">
          {idx === 0 && <ShoppingBag className="w-4 h-4 text-slate-600" />}
          {idx === 1 && <RefreshCw className="w-4 h-4 text-slate-600" />}
          {idx === 2 && <Users className="w-4 h-4 text-slate-600" />}
        </div>
        <span className="font-medium text-slate-700">{item}</span>
      </div>

      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
    </button>
  ))}
</div>

      
       

       <SalesPerformanceChart/>

     
      </div>
    </div>
  );
}