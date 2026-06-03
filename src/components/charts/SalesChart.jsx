import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// Helper function to generate exactly 30 days of daily data
const generate30DaysData = () => {
  const visualPattern = [
    22, 28, 24, 38, 30, 42, 32, // Wk 1
    52, 40, 48, 56, 60, 64, 45, // Wk 2
    30, 38, 42, 48, 54, 52, 40, // Wk 3
    46, 50, 55, 52, 44, 38, 32, 28, 25 // Wk 4 & remaining days
  ];

  return Array.from({ length: 30 }, (_, index) => {
    const dayNumber = index + 1;
    const orders = visualPattern[index] || Math.floor(Math.random() * 40) + 20;

    let colorType = 'light-grey';
    if (dayNumber === 4 || dayNumber === 13 || dayNumber === 23) {
      colorType = 'teal'; 
    } else if (dayNumber === 12) {
      colorType = 'teal'; 
    } else if (dayNumber === 14 || dayNumber === 24) {
      colorType = 'dark-slate'; 
    } else if (dayNumber >= 6 && dayNumber <= 10) {
      colorType = 'medium-grey'; 
    }

    let weekLabel = '';
    if (dayNumber === 1) weekLabel = 'WK 01';
    if (dayNumber === 8) weekLabel = 'WK 02';
    if (dayNumber === 15) weekLabel = 'WK 03';
    if (dayNumber === 22) weekLabel = 'WK 04';

    return {
      id: `day-${dayNumber}`,
      dayName: `Day ${dayNumber}`,
      orders,
      weekLabel,
      colorType,
    };
  });
};

const data = generate30DaysData();

const COLORS = {
  'teal': '#006D5B',         
  'dark-slate': '#374151',   
  'medium-grey': '#9CA3AF',  
  'light-grey': '#D1D5DB',   
};

const SalesPerformanceChart = () => {
  return (
    <div style={{
      width: '100%',
      backgroundColor: '#ffffff',
      padding: '24px',
      borderRadius: '8px',
      fontFamily: 'sans-serif'
    }}>
      {/* Header Row */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '24px'
      }}>
        <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0 }}>
          Sales Performance
        </h2>
        <button style={{
          padding: '6px 12px',
          fontSize: '12px',
          border: '1px solid #E5E7EB',
          borderRadius: '6px',
          backgroundColor: '#ffffff',
          color: '#374151',
          cursor: 'pointer'
        }}>
          Last 30 Days
        </button>
      </div>

      {/* Recharts Container - Reduced from 250px to 212px (~1cm shorter) */}
      <div style={{ width: '100%', height: 212 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barCategoryGap="25%" margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
            
            <XAxis 
              dataKey="id" 
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#9CA3AF', fontSize: 11, fontWeight: 500 }}
              tickFormatter={(id) => {
                const item = data.find(d => d.id === id);
                return item && item.weekLabel ? item.weekLabel : '';
              }} 
              interval={0}
            />
            
            <YAxis hide={true} /> 
            
            <Tooltip 
              cursor={{ fill: 'transparent' }} 
              labelFormatter={(id) => {
                const item = data.find(d => d.id === id);
                return item ? item.dayName : '';
              }}
              formatter={(value) => [`${value} Orders`, 'Volume']}
              contentStyle={{ borderRadius: '6px', fontSize: '12px' }}
            />
            
            <Bar dataKey="orders" radius={[2, 2, 0, 0]}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[entry.colorType] || COLORS['light-grey']} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default SalesPerformanceChart;