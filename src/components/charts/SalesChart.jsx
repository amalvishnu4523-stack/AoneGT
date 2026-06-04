import React, { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

import {getDashboardCharts } from "../../services/dashboardChartService";

const COLORS = {
  teal: "#006D5B",
  "dark-slate": "#374151",
  "medium-grey": "#9CA3AF",
  "light-grey": "#D1D5DB",
};

function SalesPerformanceChart() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchChartData = async () => {
    try {
      const response = await getDashboardCharts("30days");

      const chartData = response.sales_trend.map((item, index) => {
        const dayNumber = index + 1;

        let colorType = "light-grey";

        // Highlight days with orders
        if (item.orders > 0) {
          colorType = "teal";
        }

        let weekLabel = "";

        if (dayNumber === 1) weekLabel = "WK 01";
        if (dayNumber === 8) weekLabel = "WK 02";
        if (dayNumber === 15) weekLabel = "WK 03";
        if (dayNumber === 22) weekLabel = "WK 04";

        return {
          id: `day-${dayNumber}`,
          dayName: item.date,
          orders: item.orders,
          revenue: item.revenue,
          weekLabel,
          colorType,
        };
      });

      setData(chartData);
    } catch (error) {
      console.error("Error fetching chart data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChartData();
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-lg p-6">
        Loading chart...
      </div>
    );
  }

  return (
    <div
      style={{
        width: "100%",
        backgroundColor: "#ffffff",
        padding: "24px",
        borderRadius: "8px",
        fontFamily: "sans-serif",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "24px",
        }}
      >
        <h2
          style={{
            fontSize: "18px",
            fontWeight: "600",
            color: "#111827",
            margin: 0,
          }}
        >
          Sales Performance
        </h2>

        <button
          style={{
            padding: "6px 12px",
            fontSize: "12px",
            border: "1px solid #E5E7EB",
            borderRadius: "6px",
            backgroundColor: "#ffffff",
          }}
        >
          Last 30 Days
        </button>
      </div>

      <div style={{ width: "100%", height: 212 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            barCategoryGap="25%"
            margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
          >
            <XAxis
              dataKey="id"
              axisLine={false}
              tickLine={false}
              interval={0}
              tick={{ fill: "#9CA3AF", fontSize: 11 }}
              tickFormatter={(id) => {
                const item = data.find((d) => d.id === id);
                return item?.weekLabel || "";
              }}
            />

            <YAxis hide />

            <Tooltip
              cursor={{ fill: "transparent" }}
              labelFormatter={(id) => {
                const item = data.find((d) => d.id === id);
                return item?.dayName || "";
              }}
              formatter={(value, name, props) => [
                `${value} Orders`,
                `Revenue ₹${props.payload.revenue}`,
              ]}
            />

            <Bar dataKey="orders" radius={[2, 2, 0, 0]}>
              {data.map((entry, index) => (
                <Cell
                  key={index}
                  fill={COLORS[entry.colorType]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default SalesPerformanceChart;