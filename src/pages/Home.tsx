import React from 'react';
import StatsCard from '../components/StatsCard';
import { Package, Building2, Users, Truck, TrendingUp, AlertTriangle, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useStats } from '@/hooks/useStats';
import { useOrders } from '@/hooks/useOrders';
import OrderStatusBadge from '../components/OrderStatusBadge';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { stats, loading: statsLoading } = useStats();
  const { orders, loading: ordersLoading } = useOrders();

  const monthlyData = [
    { month: 'Jan', orders: 1200, revenue: 45000 },
    { month: 'Feb', orders: 1400, revenue: 52000 },
    { month: 'Mar', orders: 1100, revenue: 41000 },
    { month: 'Apr', orders: 1600, revenue: 58000 },
    { month: 'May', orders: 1800, revenue: 65000 },
    { month: 'Jun', orders: 2000, revenue: 72000 },
  ];

  const recentOrders = [
    { id: 'ORD-001', pharmacy: 'City Pharmacy', items: 15, status: 'pending', total: '$2,450' },
    { id: 'ORD-002', pharmacy: 'Health Plus', items: 8, status: 'approved', total: '$1,200' },
    { id: 'ORD-003', pharmacy: 'MediCare Center', items: 22, status: 'preparing', total: '$3,800' },
    { id: 'ORD-004', pharmacy: 'Wellness Pharmacy', items: 12, status: 'out-for-delivery', total: '$1,950' },
  ];

  const handleViewAnalytics = () => {
    navigate('/admin');
    toast.info('Navigating to Analytics Dashboard');
  };

  const handleManageInventory = () => {
    navigate('/warehouses');
    toast.info('Navigating to Warehouse Management');
  };

  const handleViewAllOrders = () => {
    navigate('/pharmacy');
    toast.info('Viewing all orders');
  };

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'inventory':
        navigate('/warehouses');
        toast.info('Managing Inventory');
        break;
      case 'users':
        navigate('/admin');
        toast.info('Managing Users');
        break;
      case 'alerts':
        toast.warning('Low stock alerts feature coming soon');
        break;
      default:
        break;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-green-600 to-blue-600 rounded-2xl text-white p-8 mb-8">
        <div className="max-w-3xl">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">
            Pharmaceutical Warehouse Management System
          </h1>
          <p className="text-lg opacity-90 mb-6">
            Streamline your pharmaceutical operations with our comprehensive management platform. 
            Monitor inventory, process orders, and manage deliveries across multiple locations.
          </p>
          <div className="flex flex-wrap gap-4">
            <button 
              onClick={handleViewAnalytics}
              className="bg-white text-green-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
            >
              View Analytics
            </button>
            <button 
              onClick={handleManageInventory}
              className="border border-white text-white px-6 py-3 rounded-lg font-semibold hover:bg-white hover:text-green-600 transition-colors"
            >
              Manage Inventory
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      {statsLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard
            title="Total Orders"
            value={stats.totalOrders.toString()}
            icon={Package}
            trend={{ value: 12, isPositive: true }}
            color="green"
          />
          <StatsCard
            title="Active Warehouses"
            value={stats.activeWarehouses.toString()}
            icon={Building2}
            color="blue"
          />
          <StatsCard
            title="Registered Pharmacies"
            value={stats.registeredPharmacies.toString()}
            icon={Users}
            trend={{ value: 8, isPositive: true }}
            color="purple"
          />
          <StatsCard
            title="Pending Deliveries"
            value={stats.pendingDeliveries.toString()}
            icon={Truck}
            color="orange"
          />
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Monthly Orders</h3>
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="orders" fill="#10b981" radius={4} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Revenue Trend</h3>
            <TrendingUp className="w-5 h-5 text-blue-600" />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Recent Orders</h3>
          <button 
            onClick={handleViewAllOrders}
            className="text-green-600 hover:text-green-700 font-medium"
          >
            View All
          </button>
        </div>
        {ordersLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Package className="w-12 h-12 mx-auto mb-3 text-gray-400" />
            <p>No orders yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Order ID</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Pharmacy</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Items</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600">Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium text-gray-900">{order.order_number}</td>
                    <td className="py-3 px-4 text-gray-600">{order.pharmacies?.name_en || 'N/A'}</td>
                    <td className="py-3 px-4 text-gray-600">{order.order_items?.length || 0} items</td>
                    <td className="py-3 px-4">
                      <OrderStatusBadge status={order.status as any} />
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-900">${Number(order.total_amount).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div 
          onClick={() => handleQuickAction('inventory')}
          className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow cursor-pointer"
        >
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <Package className="w-5 h-5 text-green-600" />
            </div>
            <h3 className="font-semibold text-gray-900">Manage Inventory</h3>
          </div>
          <p className="text-gray-600 text-sm">Add, edit, or remove medicine items from your warehouse inventory.</p>
        </div>

        <div 
          onClick={() => handleQuickAction('users')}
          className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow cursor-pointer"
        >
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <h3 className="font-semibold text-gray-900">User Management</h3>
          </div>
          <p className="text-gray-600 text-sm">Manage user roles, permissions, and access levels across the system.</p>
        </div>

        <div 
          onClick={() => handleQuickAction('alerts')}
          className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow cursor-pointer"
        >
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-orange-600" />
            </div>
            <h3 className="font-semibold text-gray-900">Low Stock Alerts</h3>
          </div>
          <p className="text-gray-600 text-sm">Monitor and manage items that are running low in stock.</p>
        </div>
      </div>
    </div>
  );
};

export default Home;
