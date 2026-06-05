import React, { useEffect, useState, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { getDashboardCharts } from '../../services/dashboardChartService';

const COLORS = {
  teal:         '#006D5B',
  'dark-slate': '#374151',
  'medium-grey':'#9CA3AF',
  'light-grey': '#D1D5DB',
};

// Map raw sales_trend array from API → chart-ready objects
const mapChartData = (salesTrend = []) =>
  salesTrend.map((item, index) => {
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
      id:        `day-${dayNumber}`,
      dayName:   item.date,                        // "2026-06-04"
      orders:    item.orders,
      revenue:   parseFloat(item.revenue || 0),
      weekLabel,
      colorType,
    };
  });

const PERIOD_OPTIONS = [
  { label: 'Last 7 Days',  value: '7days'   },
  { label: 'Last 30 Days', value: '30days'  },
  { label: 'Last 90 Days', value: '90days'  },
];

const SalesPerformanceChart = () => {
  const [chartData, setChartData]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [period, setPeriod]         = useState('30days');
  const [showDropdown, setShowDropdown] = useState(false);

  const fetchChartData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getDashboardCharts(period);
      setChartData(mapChartData(response.sales_trend ?? []));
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

  const selectedLabel = PERIOD_OPTIONS.find(o => o.value === period)?.label ?? 'Last 30 Days';

  return (
    <div style={{
      width: '100%',
      backgroundColor: '#ffffff',
      padding: '24px',
      borderRadius: '8px',
      fontFamily: 'sans-serif',
    }}>
      {/* Header Row */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '24px',
      }}>
        <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0 }}>
          Sales Performance
        </h2>

        {/* Period selector */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowDropdown(prev => !prev)}
            style={{
              padding: '6px 12px',
              fontSize: '12px',
              border: '1px solid #E5E7EB',
              borderRadius: '6px',
              backgroundColor: '#ffffff',
              color: '#374151',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            {selectedLabel}
            <span style={{ fontSize: '10px' }}>▾</span>
          </button>

          {showDropdown && (
            <div style={{
              position: 'absolute',
              right: 0,
              top: '110%',
              background: '#fff',
              border: '1px solid #E5E7EB',
              borderRadius: '6px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              zIndex: 10,
              minWidth: '140px',
              overflow: 'hidden',
            }}>
              {PERIOD_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => { setPeriod(opt.value); setShowDropdown(false); }}
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    padding: '8px 14px',
                    fontSize: '12px',
                    border: 'none',
                    background: period === opt.value ? '#F3F4F6' : '#fff',
                    color: period === opt.value ? '#006D5B' : '#374151',
                    fontWeight: period === opt.value ? '600' : '400',
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chart area */}
      <div style={{ width: '100%', height: 212 }}>
        {loading ? (
          <div style={{
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#9CA3AF',
            fontSize: '13px',
          }}>
            Loading chart…
          </div>
        ) : error ? (
          <div style={{
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#EF4444',
            fontSize: '13px',
            gap: '8px',
          }}>
            {error}
            <button
              onClick={fetchChartData}
              style={{ color: '#006D5B', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', textDecoration: 'underline' }}
            >
              Retry
            </button>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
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
                contentStyle={{ borderRadius: '6px', fontSize: '12px' }}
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