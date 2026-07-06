import React, { useEffect, useState, useCallback, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { getDashboardCharts } from '../../services/dashboardChartService';

const COLORS = {
  teal: '#006D5B',
  'dark-slate': '#374151',
  'medium-grey': '#9CA3AF',
  'light-grey': '#D1D5DB',
};

// Map raw sales_trend array from API → chart-ready objects
const mapChartData = (salesTrend = [], period = 'this_month') => {
  let filteredTrend = salesTrend;

  if (period === 'this_month') {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const currentYM = `${year}-${month}`; // e.g. "2026-07"
    filteredTrend = salesTrend.filter(item => item.date && item.date.startsWith(currentYM));
  }

  return filteredTrend.map((item, index) => {
    const dayNumber = index + 1;

    // Teal for days that actually have orders, light-grey otherwise
    const colorType = item.orders > 0 ? 'teal' : 'light-grey';

    // Week labels every 7 days — supports 7, 30, 90+ day periods
    let weekLabel = '';
    if ((dayNumber - 1) % 7 === 0) {
      const weekNum = Math.floor((dayNumber - 1) / 7) + 1;
      weekLabel = `WK ${String(weekNum).padStart(2, '0')}`;
    }

    return {
      id: `day-${dayNumber}`,
      dayName: item.date,                        // "2026-06-04"
      orders: item.orders,
      revenue: parseFloat(item.revenue || 0),
      weekLabel,
      colorType,
    };
  });
};

const PERIOD_OPTIONS = [
  { label: 'This Month', value: 'this_month' },
  { label: 'Last 7 Days', value: '7days' },
  { label: 'Last 30 Days', value: '30days' },
  { label: 'Last 90 Days', value: '90days' },
];

const SalesPerformanceChart = () => {
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState('this_month');
  const [showDropdown, setShowDropdown] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Defer chart render until after first browser paint so container has real dimensions
  useEffect(() => { setMounted(true); }, []);

  const fetchChartData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getDashboardCharts(period);
      setChartData(mapChartData(response.sales_trend ?? [], period));
    } catch (err) {
      console.error('Failed to load chart data:', err);
      setError('Failed to load chart data.');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchChartData();
  }, [fetchChartData]);

  const selectedLabel = PERIOD_OPTIONS.find(o => o.value === period)?.label ?? 'This Month';

  return (
    <div className="w-full font-sans">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0 mb-4 sm:mb-6">
        <h2 className="text-base sm:text-lg font-semibold text-slate-800 m-0">
          Sales Trend
        </h2>

        {/* Period selector */}
        <div className="relative self-start sm:self-auto z-20">
          <button
            onClick={() => setShowDropdown(prev => !prev)}
            className="px-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg bg-white text-slate-700 cursor-pointer flex items-center gap-1.5 hover:bg-slate-50 transition-colors shadow-sm"
          >
            {selectedLabel}
            <span className="text-[10px]">▾</span>
          </button>

          {showDropdown && (
            <div className="absolute left-0 sm:left-auto sm:right-0 top-[110%] bg-white border border-slate-200 rounded-lg shadow-lg min-w-[140px] overflow-hidden">
              {PERIOD_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => { setPeriod(opt.value); setShowDropdown(false); }}
                  className={`block w-full text-left px-3.5 py-2 text-xs sm:text-sm border-none cursor-pointer transition-colors ${period === opt.value
                    ? 'bg-slate-100 text-[#006D5B] font-semibold'
                    : 'bg-white text-slate-700 font-normal hover:bg-slate-50'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chart area */}
      <div className="w-full" style={{ minHeight: 200, height: 'clamp(200px, 30vw, 300px)' }}>
        {loading ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm">
            Loading chart…
          </div>
        ) : error ? (
          <div className="h-full flex items-center justify-center text-red-500 text-sm gap-2">
            {error}
            <button
              onClick={fetchChartData}
              className="text-[#006D5B] bg-transparent border-none cursor-pointer text-sm underline hover:text-[#005043]"
            >
              Retry
            </button>
          </div>
        ) : !mounted ? (
          <div className="h-full" />
        ) : (
          <ResponsiveContainer width="100%" aspect={4}>
            <BarChart
              data={chartData}
              barCategoryGap="25%"
              margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
            >
              <XAxis
                dataKey="id"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#9CA3AF', fontSize: 11, fontWeight: 500 }}
                tickFormatter={(id) => {
                  const item = chartData.find(d => d.id === id);
                  return item?.weekLabel ?? '';
                }}
                interval={6}
              />

              <YAxis hide={true} />

              <Tooltip
                cursor={{ fill: 'transparent' }}
                labelFormatter={(id) => {
                  const item = chartData.find(d => d.id === id);
                  return item?.dayName ?? '';
                }}
                formatter={(value, name, props) => {
                  const { revenue } = props.payload;
                  return [
                    `${value} Orders  |  AED ${revenue.toFixed(2)}`,
                    'Sales',
                  ];
                }}
                contentStyle={{ borderRadius: '8px', fontSize: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />

              <Bar dataKey="orders" radius={[2, 2, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[entry.colorType] ?? COLORS['light-grey']}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default SalesPerformanceChart;