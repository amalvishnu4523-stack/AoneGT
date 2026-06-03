import React, { useState, useMemo } from 'react';
import { MdOutlineKeyboardArrowRight } from "react-icons/md";
export default function OrderManagement() {

    
  // State management for filters and inputs
  const [searchQuery, setSearchQuery] = useState('');
  const [storeFilter, setStoreFilter] = useState('All Stores');
  const [statusFilter, setStatusFilter] = useState('All');
  
  // Date system states
  const [dateRangeType, setDateRangeType] = useState('All Time'); // 'All Time', '7days', 'thisMonth', 'custom'
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const [selectedOrders, setSelectedOrders] = useState([]);
  
  // Drawer visibility controls
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);

  // Initial order dataset containing full explicit delivery tracking variables and formatted date properties
  const initialOrders = [
    { 
      id: '#GT-1001', 
      name: 'Elena Martinez', 
      email: 'elena.m@example.com', 
      initials: 'EM', 
      store: 'Store A', 
      date: 'May 28, 2026',
      timestamp: new Date('2026-05-28'), 
      total: '$1,240.00', 
      status: 'Pending', 
      statusBg: '#FFF7ED', 
      statusText: '#9A3412', 
      avatar: null,
      subtotal: '$1,240.00',
      tax: '$0.00',
      shipping: 'FREE',
      items: [
        { name: 'Pro Ultra Laptop Chassis', sku: 'CH-990-PU', qty: 1, price: '$899.00', icon: 'package_2' },
        { name: 'Optical RAM Stick 16GB', sku: 'ME-16GB-D5', qty: 2, price: '$341.00', icon: 'memory' }
      ]
    },
    { 
      id: '#GT-1002', 
      name: 'James Wilson', 
      email: 'j.wilson@corp.com', 
      initials: null, 
      store: 'Store C', 
      date: 'Jun 02, 2026',
      timestamp: new Date('2026-06-02'), 
      total: '$542.50', 
      status: 'Confirmed', 
      statusBg: '#EFF6FF', 
      statusText: '#1E40AF', 
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDxUW6pItoyn1oMxZOLFx7c1aQLKPveICiWH8ELo3aQ3hdwCBbtgKCUP8bZPj-gQyeSye1S3jdoPmHp_rGA1D6FBnHuAS8eG93i64k0BKuoSj1SEUs0VG4ze24WEFL4GCjmRnN9fkciqJ-jbn-sgAAAsIVHJVCcgjvLR92zx-f5vsNxrUSb6mttqMb4DV8TgrRVXsnhr21BkWczSM63m5SJVAIDimSAIajYi8b-zN55ZgmFF3WZCIzvTXhOCkgyYbYTH9N1-o-mMmw',
      subtotal: '$542.50',
      tax: '$0.00',
      shipping: 'FREE',
      items: [
        { name: 'Ergonomic Mechanical Keyboard', sku: 'KB-ERGO-99', qty: 1, price: '$342.50', icon: 'keyboard' },
        { name: 'Wireless Precision Mouse', sku: 'MS-WRLS-02', qty: 2, price: '$100.00', icon: 'mouse' }
      ]
    },
    { 
      id: '#GT-1003', 
      name: 'Sarah Koenig', 
      email: 'skoenig@web.de', 
      initials: 'SK', 
      store: 'Store B', 
      date: 'May 30, 2026',
      timestamp: new Date('2026-05-30'), 
      total: '$2,100.00', 
      status: 'Confirmed', 
      statusBg: '#EEF2FF', 
      statusText: '#3730A3', 
      avatar: null,
      subtotal: '$2,100.00',
      tax: '$0.00',
      shipping: 'FREE',
      items: [
        { name: 'UltraWide Curved Monitor 34"', sku: 'MN-UW34-C', qty: 2, price: '$1,050.00', icon: 'desktop_windows' }
      ]
    },
    { 
      id: '#GT-1004', 
      name: 'Chen Wei', 
      email: 'wei.chen@tech.cn', 
      initials: null, 
      store: 'Store A', 
      date: 'Jun 01, 2026',
      timestamp: new Date('2026-06-01'), 
      total: '$95.00', 
      status: 'Out for Delivery', 
      statusBg: '#F0F9FF', 
      statusText: '#075985', 
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDysE1Lq_WOn8dW7PLzAqyQaWsmJwBtsuF080RJFYdIihD_67Pi8DOObRjy5ExEj6rFROEI35EvQEhtAqY5wofbPXhZplP1YEnYeaizCNxVT5zfZ-WVDrTBHTXEGjkYEtod6ajmGNn-QIzaOW_f1h9JAQ1HOpMTkJD7NMC6_OYwpHsLmipCNKeRES5tEvruCUdgP2pSc7VEXMft0hfIuRJKsi-fnt9pLZNH-w00TgF0njnJIojOm9kx_bb4865PXOc8ePMvZYiier0',
      subtotal: '$95.00',
      tax: '$0.00',
      shipping: 'FREE',
      items: [
        { name: 'USB-C Multi-Port Adapter', sku: 'AD-USBC-04', qty: 1, price: '$95.00', icon: 'electrical_services' }
      ]
    },
    { 
      id: '#GT-1005', 
      name: 'David Rossi', 
      email: 'd.rossi@italy.io', 
      initials: 'DR', 
      store: 'Store B', 
      date: 'May 15, 2026',
      timestamp: new Date('2026-05-15'), 
      total: '$3,421.15', 
      status: 'Delivered', 
      statusBg: '#F0FDF4', 
      statusText: '#166534', 
      avatar: null,
      subtotal: '$3,421.15',
      tax: '$0.00',
      shipping: 'FREE',
      items: [
        { name: 'AI Workstation Suite Tower', sku: 'WK-AI-TWR7', qty: 1, price: '$3,421.15', icon: 'developer_board' }
      ]
    },
    { 
      id: '#GT-1006', 
      name: 'Anita Baker', 
      email: 'baker_a@music.com', 
      initials: null, 
      store: 'Store C', 
      date: 'Apr 25, 2026',
      timestamp: new Date('2026-04-25'), 
      total: '$12.00', 
      isErrorTotal: true, 
      status: 'Cancelled', 
      statusBg: '#FEF2F2', 
      statusText: '#991B1B', 
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA-g-klhPMuQfKHl99ZcWwYDO3Q_UwONjLOQYAf1tpCx6Z46PmpwNrclI-AQmSEtgo-NSAmATXJfz0Z_548xucNgC_B6kWisF8hNwj59i_wQ14tS8Pu3G7r2GDx5yEChr6F70RPh-4JSqcKe5A3sasL3VpJP_J5weFOnbuTcXX3MD3MYEd6fYrLBNDa4oEhpNMAT9uY1L40tifdWGTjk1n-I9DPomSx_MqQHfxMLYaTrCLYI3aCSBrYAvYt0kvJ9TOVbfvi2g3x3Sk',
      subtotal: '$12.00',
      tax: '$0.00',
      shipping: 'FREE',
      items: [
        { name: 'Braided Cable Tie Wraps', sku: 'CB-TIES-BR', qty: 1, price: '$12.00', icon: 'cable' }
      ]
    }
  ];

  // Core filter calculation layout 
  const filteredOrders = useMemo(() => {
    // Evaluation anchors referencing current date system parameters (June 2026 baseline anchor)
    const currentAnchor = new Date('2026-06-03');
    
    return initialOrders.filter(order => {
      // 1. Search Query parsing across Name, Email, and Order Number IDs
      const matchesSearch = 
        order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.email.toLowerCase().includes(searchQuery.toLowerCase());
      
      // 2. Store Selection Filter
      const matchesStore = storeFilter === 'All Stores' || order.store === storeFilter;
      
      // 3. Delivery Status Filter
      const matchesStatus = statusFilter === 'All' || order.status === statusFilter;

      // 4. Date Range Logic
      let matchesDate = true;
      const orderTime = order.timestamp.getTime();

      if (dateRangeType === '7days') {
        const sevenDaysAgo = new Date(currentAnchor);
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        matchesDate = orderTime >= sevenDaysAgo.getTime() && orderTime <= currentAnchor.getTime();
      } else if (dateRangeType === 'thisMonth') {
        const startOfMonth = new Date(currentAnchor.getFullYear(), currentAnchor.getMonth(), 1);
        matchesDate = orderTime >= startOfMonth.getTime() && orderTime <= currentAnchor.getTime();
      } else if (dateRangeType === 'custom') {
        if (customStartDate) {
          const start = new Date(customStartDate);
          start.setHours(0,0,0,0);
          matchesDate = matchesDate && orderTime >= start.getTime();
        }
        if (customEndDate) {
          const end = new Date(customEndDate);
          end.setHours(23,59,59,999);
          matchesDate = matchesDate && orderTime <= end.getTime();
        }
      }

      return matchesSearch && matchesStore && matchesStatus && matchesDate;
    });
  }, [searchQuery, storeFilter, statusFilter, dateRangeType, customStartDate, customEndDate]);

  // Mass Checkbox toggle control
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedOrders(filteredOrders.map(order => order.id));
    } else {
      setSelectedOrders([]);
    }
  };

  // Row selection checkbox toggle 
  const handleSelectOrder = (id) => {
    setSelectedOrders(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="bg-[#f7f9fb] text-[#191c1e] font-['Inter'] min-h-screen antialiased flex flex-col">
      
      <div className="p-6 flex-1 flex flex-col">
        
        {/* Header Section */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-[36px] font-bold text-[#191c1e] tracking-tight">Orders</h2>
            <p className="text-[14px] text-[#45464d]">Manage and track your customer orders in real-time.</p>
          </div>
          {/* <button className="bg-black text-white py-3 px-6 rounded-xl text-[14px] font-semibold flex items-center gap-2 hover:shadow-lg hover:translate-y-[-1px] transition-all">
            <span className="material-symbols-outlined">add</span>
            New Order
          </button> */}
        </div>

        {/* Filter Bar Section */}
        <section className="bg-white rounded-xl border border-[#c6c6cd] p-4 mb-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            
            {/* Search Module Element */}
            <div>
              <label className="text-[12px] font-medium tracking-wider text-[#45464d] mb-1 block">Search</label>
              <div className="relative">
                
                <input 
                  className="w-full border border-[#c6c6cd] rounded-lg pl-9 pr-4 py-2 text-[14px] focus:border-[#3980f4] focus:ring-1 focus:ring-[#3980f4] outline-none transition-all" 
                  placeholder="Id, Name, or Email address..." 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            {/* Store Selection Element */}
            <div>
              <label className="text-[12px] font-medium tracking-wider text-[#45464d] mb-1 block">Store</label>
              <select 
                className="w-full border border-[#c6c6cd] rounded-lg px-2 py-2 text-[14px] bg-white focus:border-[#3980f4] focus:ring-0 outline-none"
                value={storeFilter}
                onChange={(e) => setStoreFilter(e.target.value)}
              >
                <option value="All Stores">All Stores</option>
                <option value="Store A">Store A</option>
                <option value="Store B">Store B</option>
                <option value="Store C">Store C</option>
              </select>
            </div>

            {/* Order Delivery Status Element */}
            <div>
              <label className="text-[12px] font-medium tracking-wider text-[#45464d] mb-1 block">Order Status</label>
              <select 
                className="w-full border border-[#c6c6cd] rounded-lg px-2 py-2 text-[14px] bg-white focus:border-[#3980f4] focus:ring-0 outline-none"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Out for Delivery">Out for Delivery</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            {/* Date Picker Range Strategy Selector */}
            <div>
              <label className="text-[12px] font-medium tracking-wider text-[#45464d] mb-1 block">Date Range</label>
              <select 
                className="w-full border border-[#c6c6cd] rounded-lg px-2 py-2 text-[14px] bg-white focus:border-[#3980f4] focus:ring-0 outline-none"
                value={dateRangeType}
                onChange={(e) => setDateRangeType(e.target.value)}
              >
                <option value="All Time">All Time</option>
                <option value="7days">Last 7 Days</option>
                <option value="thisMonth">This Month</option>
                <option value="custom">Custom Dates</option>
              </select>
            </div>

          </div>

          {/* Collapsible Manual Custom Date Fields Container */}
          {dateRangeType === 'custom' && (
            <div className="flex gap-4 mt-4 p-3 bg-[#f2f4f6] rounded-lg animate-fadeIn">
              <div className="w-1/2">
                <label className="text-[11px] font-semibold text-[#45464d] mb-1 block">Start Date</label>
                <input 
                  type="date"
                  className="w-full border border-[#c6c6cd] rounded-md px-2 py-1 text-[13px]"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                />
              </div>
              <div className="w-1/2">
                <label className="text-[11px] font-semibold text-[#45464d] mb-1 block">End Date</label>
                <input 
                  type="date"
                  className="w-full border border-[#c6c6cd] rounded-md px-2 py-1 text-[13px]"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                />
              </div>
            </div>
          )}
        </section>


        

        {/* Data Table Container */}
        <section className="bg-white rounded-xl border border-[#c6c6cd] shadow-sm overflow-hidden flex flex-col mb-auto">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f2f4f6] border-b border-[#c6c6cd]">
                  <th className="px-6 py-4 text-[12px] font-medium tracking-wider text-[#505f76] uppercase w-12">
                    <input 
                      type="checkbox" 
                      className="rounded border-[#c6c6cd] text-black focus:ring-black"
                      onChange={handleSelectAll}
                      checked={filteredOrders.length > 0 && selectedOrders.length === filteredOrders.length}
                    />
                  </th>
                  <th className="px-6 py-4 text-[12px] font-medium tracking-wider text-[#505f76] uppercase">Order ID</th>
                  <th className="px-6 py-4 text-[12px] font-medium tracking-wider text-[#505f76] uppercase">Customer</th>
                  <th className="px-6 py-4 text-[12px] font-medium tracking-wider text-[#505f76] uppercase">Store</th>
                  <th className="px-6 py-4 text-[12px] font-medium tracking-wider text-[#505f76] uppercase">Date</th>
                  <th className="px-6 py-4 text-[12px] font-medium tracking-wider text-[#505f76] uppercase">Total</th>
                  <th className="px-6 py-4 text-[12px] font-medium tracking-wider text-[#505f76] uppercase">Status</th>
                  <th className="px-6 py-4 text-[12px] font-medium tracking-wider text-[#505f76] uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c6c6cd]">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-10 text-[14px] text-[#45464d] bg-[#f7f9fb]/50">
                      No metrics match the defined filters.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order, idx) => {
                    const isChecked = selectedOrders.includes(order.id);
                    return (
                      <tr 
                        key={idx} 
                        className={`hover:bg-[#f2f4f6] transition-colors group ${isChecked ? 'bg-[#d0e1fb]/20' : ''}`}
                      >
                        <td className="px-6 py-4">
                          <input 
                            type="checkbox" 
                            className="rounded border-[#c6c6cd] text-black focus:ring-black"
                            checked={isChecked}
                            onChange={() => handleSelectOrder(order.id)}
                          />
                        </td>
                        <td className="px-6 py-4 font-['JetBrains_Mono'] text-[13px] font-semibold">{order.id}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            {order.avatar ? (
                              <img alt="Customer avatar" className="w-8 h-8 rounded-full" src={order.avatar} />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-[#e6e8ea] flex items-center justify-center text-[12px] font-bold">
                                {order.initials}
                              </div>
                            )}
                            <div>
                              <p className="text-[14px] font-semibold text-[#191c1e] leading-tight">{order.name}</p>
                              <p className="text-[12px] text-[#45464d]">{order.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-[14px]">{order.store}</td>
                        <td className="px-6 py-4 text-[14px] text-[#45464d]">{order.date}</td>
                        <td className={`px-6 py-4 text-[14px] font-semibold ${order.isErrorTotal ? 'text-[#ba1a1a]' : 'text-[#191c1e]'}`}>
                          {order.total}
                        </td>
                        <td className="px-6 py-4">
                          <span 
                            className="inline-flex items-center px-2 py-[2px] rounded-full text-[12px] font-bold whitespace-nowrap"
                            style={{ backgroundColor: order.statusBg, color: order.statusText }}
                          >
                            {order.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button 
                            type="button"
                            onClick={() => {
                              setActiveOrder(order);
                              setIsDrawerOpen(true);
                            }}
                            className="text-[#3980f4] text-[14px] font-semibold hover:underline underline-offset-4"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-4 bg-[#f2f4f6] border-t border-[#c6c6cd] flex items-center justify-between">
            <p className="text-[14px] text-[#45464d]">Showing <span className="font-semibold text-[#191c1e]">1-{filteredOrders.length}</span> of <span className="font-semibold text-[#191c1e]">{filteredOrders.length}</span> orders</p>
            <div className="flex items-center gap-1">
              <button className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] transition-colors text-[#76777d]">
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              <button className="w-8 h-8 rounded-lg flex items-center justify-center bg-black text-white text-[14px] font-semibold">1</button>
              <button className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] text-[14px] font-semibold transition-colors">2</button>
              <button className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] text-[14px] font-semibold transition-colors">3</button>
              <span className="px-1 text-[#76777d]">...</span>
              <button className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] text-[14px] font-semibold transition-colors">6</button>
              <button className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#e6e8ea] transition-colors text-[#76777d]">
                <span className="material-symbols-outlined"><MdOutlineKeyboardArrowRight /></span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Footer Summary */}

      
      {/* <footer className="px-6 py-4 border-t border-[#c6c6cd] bg-[#f7f9fb] flex items-center justify-between gap-8 w-full mt-auto">
        <div className="flex gap-8">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-black"></div>
            <span className="text-[14px] text-[#45464d]"><span className="font-bold text-[#191c1e]">24</span> Active Orders</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#166534]"></div>
            <span className="text-[14px] text-[#45464d]"><span className="font-bold text-[#191c1e]">142</span> Fulfilled Today</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#9A3412]"></div>
            <span className="text-[14px] text-[#45464d]"><span className="font-bold text-[#191c1e]">8</span> Needs Attention</span>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[12px] font-medium tracking-tighter text-[#505f76] uppercase">System Health: 99.9%</span>
        </div>
      </footer> */}






      {/* Modal Drawer Backdrop Overlay */}
      <div 
        className={`fixed inset-0 z-[60] bg-[#191c1e]/30 backdrop-blur-sm transition-opacity duration-300 ${isDrawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsDrawerOpen(false)}
      >






        {/* Drawer Panel Container */}
        <div 
          className="absolute right-0 top-0 h-full w-[400px] md:w-[500px] bg-white shadow-2xl transform transition-transform duration-300 ease-in-out"
          style={{ transform: isDrawerOpen ? 'translateX(0)' : 'translateX(100%)' }}
          onClick={(e) => e.stopPropagation()}
        >
          {
          
          
        //   activeOrder && (
        //     <div className="h-full flex flex-col">
        //       <div className="sticky top-0 px-6 py-4 bg-white border-b border-[#c6c6cd] flex items-center justify-between">
        //         <h3 className="text-[20px] font-semibold">Order Details {activeOrder.id}</h3>
        //         <button 
        //           type="button"
        //           className="w-10 h-10 rounded-full hover:bg-[#f2f4f6] flex items-center justify-center transition-colors" 
        //           onClick={() => setIsDrawerOpen(false)}
        //         >
        //           <span className="material-symbols-outlined">close</span>
        //         </button>
        //       </div>
              
        //       <div className="flex-1 overflow-y-auto p-6">
        //         {/* Drawer Content Space */}
        //         <div className="mb-6 p-4 rounded-xl bg-[#f2f4f6]">
        //           <div className="flex justify-between items-center mb-4">
        //             <span className="text-[14px] font-semibold uppercase text-[#505f76]">Delivery Status</span>
        //             <span 
        //               className="px-2 py-[2px] rounded-full text-[12px] font-bold"
        //               style={{ backgroundColor: activeOrder.statusBg, color: activeOrder.statusText }}
        //             >
        //               {activeOrder.status}
        //             </span>
        //           </div>
        //           <p className="text-[14px] text-[#45464d] mb-1">Customer</p>
        //           <h4 className="text-[18px] font-bold">{activeOrder.name}</h4>
        //           <p className="font-['JetBrains_Mono'] text-[13px] text-[#505f76]">{activeOrder.email}</p>
        //         </div>

        //         <h5 className="text-[14px] font-semibold mb-2 border-b border-[#c6c6cd] pb-1">Order Items</h5>
        //         <div className="space-y-4 mb-6">
        //           {activeOrder.items?.map((item, index) => (
        //             <div key={index} className="flex gap-4 items-center">
        //               <div className="w-12 h-12 bg-[#e6e8ea] rounded-lg flex items-center justify-center">
        //                 <span className="material-symbols-outlined text-[#76777d]">{item.icon || 'package_2'}</span>
        //               </div>
        //               <div className="flex-1">
        //                 <p className="text-[14px] font-semibold">{item.name}</p>
        //                 <p className="text-[14px] text-[#505f76]">SKU: {item.sku}</p>
        //               </div>
        //               <div className="text-right">
        //                 <p className="text-[14px] font-semibold">{item.qty}x</p>
        //                 <p className="text-[14px] font-semibold">{item.price}</p>
        //               </div>
        //             </div>
        //           ))}
        //         </div>

        //         <div className="space-y-2 bg-white border border-[#c6c6cd] p-4 rounded-xl">
        //           <div className="flex justify-between text-[14px]">
        //             <span className="text-[#45464d]">Subtotal</span>
        //             <span>{activeOrder.subtotal}</span>
        //           </div>
        //           <div className="flex justify-between text-[14px]">
        //             <span className="text-[#45464d]">Tax (VAT 0%)</span>
        //             <span>{activeOrder.tax}</span>
        //           </div>
        //           <div className="flex justify-between text-[14px]">
        //             <span className="text-[#45464d]">Shipping</span>
        //             <span className="text-[#166534] font-semibold">{activeOrder.shipping}</span>
        //           </div>
        //           <div className="h-[1px] bg-[#c6c6cd] my-1"></div>
        //           <div className="flex justify-between text-[20px] font-semibold">
        //             <span>Total</span>
        //             <span>{activeOrder.total}</span>
        //           </div>
        //         </div>
        //       </div>

        //       <div className="sticky bottom-0 p-6 bg-white border-t border-[#c6c6cd] flex gap-4">
        //         <button type="button" className="flex-1 py-4 bg-black text-white rounded-xl text-[14px] font-semibold hover:opacity-90 transition-all">Approve Order</button>
        //         <button type="button" className="flex-1 py-4 border border-[#76777d] rounded-xl text-[14px] font-semibold hover:bg-[#f2f4f6] transition-all">Print Invoice</button>
        //       </div>
        //     </div>
        //   )
          
          }
        </div>
      </div>

    </div>
  );
}