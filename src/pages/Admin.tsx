import React, { useEffect, useMemo, useState } from 'react';
import StatsCard from '../components/StatsCard';
import RoleManager from '../components/RoleManager';
import OrderStatusBadge from '../components/OrderStatusBadge';
import { Users, Shield, Building2, Package, Plus, Edit, Trash2, Eye, BarChart3, Loader2, MapPin, Clock, FileText, Download, Search, Filter, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { toast } from 'react-toastify';
import { supabase } from '@/integrations/supabase/client';
import { useOrders } from '@/hooks/useOrders';
import { useActivityLog } from '@/hooks/useActivityLog';
import { usePharmacies } from '@/hooks/usePharmacies';
import { exportToCSV, exportToPDF, formatDate, formatDuration, getTimeDifference } from '@/utils/exportUtils';
import type { Database } from '@/integrations/supabase/types';

type AppRole = 'admin' | 'supervisor' | 'pharmacy' | 'representative' | 'delivery' | 'warehouse_manager';

interface ManagedUser {
  id: string;
  name: string;
  email: string;
  roles: AppRole[];
  status: 'active' | 'pending';
  lastLogin: string;
}

const roleLabels: Record<AppRole, string> = {
  admin: 'مدير النظام',
  supervisor: 'مشرف',
  pharmacy: 'صيدلية',
  representative: 'مندوب مبيعات',
  delivery: 'توصيل',
  warehouse_manager: 'مدير مستودع'
};

const roleOptions: AppRole[] = ['admin', 'supervisor', 'pharmacy', 'representative', 'delivery', 'warehouse_manager'];

const Admin: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'users' | 'pharmacies' | 'analytics' | 'roles' | 'governorates' | 'orders' | 'activity' | 'time-analytics'>('dashboard');
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [allProfiles, setAllProfiles] = useState<{ id: string; email: string | null; full_name: string | null }[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserFullName, setNewUserFullName] = useState('');
  const [newUserRole, setNewUserRole] = useState<AppRole>('pharmacy');
  const [addUserLoading, setAddUserLoading] = useState(false);
  
  // Governorate & Region Management
  const [governorates, setGovernorates] = useState<Array<{ id: string; name_ar: string; name_en: string; code: string; is_active: boolean }>>([]);
  const [regions, setRegions] = useState<Array<{ id: string; name_ar: string; name_en: string; code: string; governorate_id: string; is_active: boolean }>>([]);
  const [isGovernorateModalOpen, setIsGovernorateModalOpen] = useState(false);
  const [isRegionModalOpen, setIsRegionModalOpen] = useState(false);
  const [selectedGovernorate, setSelectedGovernorate] = useState<string>('');
  const [governorateForm, setGovernorateForm] = useState({ id: '', name_ar: '', name_en: '', code: '', is_active: true });
  const [regionForm, setRegionForm] = useState({ id: '', name_ar: '', name_en: '', code: '', governorate_id: '', is_active: true });
  
  // Orders Management
  const { orders, loading: ordersLoading } = useOrders();
  const [orderFilter, setOrderFilter] = useState<{ status?: string; dateFrom?: string; dateTo?: string }>({});
  
  // Pharmacies Management
  const { pharmacies, loading: pharmaciesLoading } = usePharmacies();
  const [isPharmacyModalOpen, setIsPharmacyModalOpen] = useState(false);
  const [pharmacyForm, setPharmacyForm] = useState({
    id: '',
    name_ar: '',
    name_en: '',
    license_number: '',
    phone: '',
    email: '',
    address: '',
    governorate_id: '',
    region_id: '',
    user_id: '',
    is_active: true,
  });
  
  // Activity Log
  const [activityLogs, setActivityLogs] = useState<Array<any>>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityFilter, setActivityFilter] = useState<{ type?: string; dateFrom?: string; dateTo?: string }>({});
  
  // Time Analytics
  const [timeAnalytics, setTimeAnalytics] = useState<any>(null);

  const roleColorMap: Record<AppRole, string> = {
    admin: '#ef4444',
    supervisor: '#a855f7',
    pharmacy: '#10b981',
    representative: '#3b82f6',
    delivery: '#f97316',
    warehouse_manager: '#6366f1',
  };

  const analyticsData = useMemo(() => {
    const now = new Date();
    const data: Array<{ month: string; orders: number; revenue: number }> = [];

    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const monthLabel = monthDate.toLocaleString('en-US', { month: 'short' });

      const ordersForMonth = orders.filter((order) => {
        if (!order.created_at) return false;
        const createdAt = new Date(order.created_at);
        return (
          createdAt.getUTCFullYear() === monthDate.getUTCFullYear() &&
          createdAt.getUTCMonth() === monthDate.getUTCMonth()
        );
      });

      const revenue = ordersForMonth.reduce((sum, order) => sum + (Number(order.total_amount) || 0), 0);

      data.push({
        month: monthLabel,
        orders: ordersForMonth.length,
        revenue: Number(revenue.toFixed(2)),
      });
    }

    return data;
  }, [orders]);

  const roleDistribution = useMemo(() => {
    const counts = new Map<AppRole, number>();

    users.forEach((user) => {
      user.roles.forEach((role) => {
        counts.set(role, (counts.get(role) || 0) + 1);
      });
    });

    return Array.from(counts.entries()).map(([role, value]) => ({
      name: roleLabels[role],
      value,
      color: roleColorMap[role] || '#0ea5e9',
    }));
  }, [users]);

  const totalUsers = users.length;
  const activePharmaciesCount = pharmacies.filter((pharmacy) => pharmacy.is_active).length;
  const uniqueRolesCount = new Set(users.flatMap((user) => user.roles)).size;
  const currentMonthOrders = analyticsData.at(-1)?.orders ?? orders.length;
  const previousMonthOrders = analyticsData.length > 1 ? analyticsData.at(-2)?.orders ?? 0 : null;
  const monthlyOrdersTrendValue =
    previousMonthOrders !== null ? currentMonthOrders - previousMonthOrders : null;
  const totalRevenue = analyticsData.reduce((sum, month) => sum + month.revenue, 0);
  const ordersToday = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    return orders.filter((order) => order.created_at && new Date(order.created_at) >= startOfDay).length;
  }, [orders]);

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);

      const { data: profileRows, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, email, updated_at');

      if (profilesError) throw profilesError;

      const { data: rolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      setAllProfiles(profileRows || []);

      const mergedUsers: ManagedUser[] = (profileRows || []).map((profile) => {
        const profileRoles = (rolesData || [])
          .filter((role) => role.user_id === profile.id)
          .map((role) => role.role as AppRole);

        return {
          id: profile.id,
          name: profile.full_name || 'بدون اسم',
          email: profile.email || '',
          roles: profileRoles,
          status: profileRoles.length > 0 ? 'active' : 'pending',
          lastLogin: profile.updated_at
            ? new Date(profile.updated_at).toISOString().split('T')[0]
            : '—',
        };
      });

      setUsers(mergedUsers);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('تعذر تحميل المستخدمين');
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchGovernorates();
    fetchRegions();
    fetchActivityLogs();
    fetchTimeAnalytics();
  }, []);

  // Fetch Governorates
  const fetchGovernorates = async () => {
    try {
      const { data, error } = await supabase
        .from('governorates')
        .select('*')
        .order('name_en', { ascending: true });
      if (error) throw error;
      setGovernorates(data || []);
    } catch (error) {
      console.error('Error fetching governorates:', error);
      toast.error('تعذر تحميل المحافظات');
    }
  };

  // Fetch Regions
  const fetchRegions = async () => {
    try {
      const { data, error } = await supabase
        .from('regions')
        .select('*')
        .order('name_en', { ascending: true });
      if (error) throw error;
      setRegions(data || []);
    } catch (error) {
      console.error('Error fetching regions:', error);
      toast.error('تعذر تحميل المناطق');
    }
  };

  // Fetch Activity Logs
  const fetchActivityLogs = async () => {
    try {
      setActivityLoading(true);
      let query = supabase
        .from('activity_logs')
        .select(`
          *,
          profiles:user_id (full_name, email)
        `)
        .order('created_at', { ascending: false })
        .limit(500);

      if (activityFilter.type) {
        query = query.eq('activity_type', activityFilter.type as Database['public']['Enums']['activity_type']);
      }
      if (activityFilter.dateFrom) {
        query = query.gte('created_at', activityFilter.dateFrom);
      }
      if (activityFilter.dateTo) {
        query = query.lte('created_at', activityFilter.dateTo);
      }

      const { data, error } = await query;
      if (error) throw error;
      setActivityLogs(data || []);
    } catch (error) {
      console.error('Error fetching activity logs:', error);
      toast.error('تعذر تحميل سجل الأنشطة');
    } finally {
      setActivityLoading(false);
    }
  };

  // Fetch Time Analytics
  const fetchTimeAnalytics = async () => {
    try {
      const { data: ordersData, error } = await supabase
        .from('orders')
        .select('*')
        .in('status', ['delivered', 'ready_for_delivery', 'out_for_delivery'])
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      if (error) throw error;

      const analytics = {
        totalOrders: ordersData?.length || 0,
        avgReviewTime: 0,
        avgPrepTime: 0,
        avgDeliveryTime: 0,
        totalReviewTime: 0,
        totalPrepTime: 0,
        totalDeliveryTime: 0,
        reviewCount: 0,
        prepCount: 0,
        deliveryCount: 0,
      };

      ordersData?.forEach((order: any) => {
        if (order.review_started_at && order.approved_at) {
          const time = getTimeDifference(order.review_started_at, order.approved_at);
          if (time) {
            analytics.totalReviewTime += time;
            analytics.reviewCount++;
          }
        }
        if (order.preparing_started_at && order.ready_at) {
          const time = getTimeDifference(order.preparing_started_at, order.ready_at);
          if (time) {
            analytics.totalPrepTime += time;
            analytics.prepCount++;
          }
        }
        if (order.picked_up_at && order.delivered_at) {
          const time = getTimeDifference(order.picked_up_at, order.delivered_at);
          if (time) {
            analytics.totalDeliveryTime += time;
            analytics.deliveryCount++;
          }
        }
      });

      analytics.avgReviewTime = analytics.reviewCount > 0 ? analytics.totalReviewTime / analytics.reviewCount : 0;
      analytics.avgPrepTime = analytics.prepCount > 0 ? analytics.totalPrepTime / analytics.prepCount : 0;
      analytics.avgDeliveryTime = analytics.deliveryCount > 0 ? analytics.totalDeliveryTime / analytics.deliveryCount : 0;

      setTimeAnalytics(analytics);
    } catch (error) {
      console.error('Error fetching time analytics:', error);
    }
  };

  const resetAddUserForm = () => {
    setNewUserEmail('');
    setNewUserFullName('');
    setNewUserRole('pharmacy');
  };

  const handleAddUser = () => {
    resetAddUserForm();
    setIsAddUserModalOpen(true);
  };

  const handleEditUser = (id: string) => {
    toast.info(`Editing user ${id}`);
  };

  const handleDeleteUser = (id: string) => {
    toast.info(`ميزة حذف المستخدم ${id} قيد التطوير`);
  };

  const handleViewUser = (id: string) => {
    toast.info(`Viewing user ${id}`);
  };

  const handleAddPharmacy = () => {
    setPharmacyForm({
      id: '',
      name_ar: '',
      name_en: '',
      license_number: '',
      phone: '',
      email: '',
      address: '',
      governorate_id: '',
      region_id: '',
      user_id: '',
      is_active: true,
    });
    setIsPharmacyModalOpen(true);
  };

  const handleEditPharmacy = (id: string) => {
    const pharmacy = pharmacies.find(p => p.id === id);
    if (pharmacy) {
      setPharmacyForm({
        id: pharmacy.id,
        name_ar: pharmacy.name_ar,
        name_en: pharmacy.name_en,
        license_number: pharmacy.license_number,
        phone: pharmacy.phone,
        email: pharmacy.email || '',
        address: pharmacy.address,
        governorate_id: pharmacy.governorate_id,
        region_id: pharmacy.region_id,
        user_id: pharmacy.user_id,
        is_active: pharmacy.is_active,
      });
      setIsPharmacyModalOpen(true);
    }
  };

  const handleDeletePharmacy = async (id: string) => {
    const pharmacy = pharmacies.find(p => p.id === id);
    if (!pharmacy) return;

    const confirmed = window.confirm(`هل أنت متأكد من حذف الصيدلية ${pharmacy.name_ar || pharmacy.name_en}?`);
    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from('pharmacies')
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;
      toast.success('تم حذف الصيدلية بنجاح');
    } catch (error: any) {
      console.error('Error deleting pharmacy:', error);
      toast.error(error?.message || 'تعذر حذف الصيدلية');
    }
  };

  const handleViewPharmacy = (id: string) => {
    const pharmacy = pharmacies.find(p => p.id === id);
    if (pharmacy) {
      toast.info(`الصيدلية: ${pharmacy.name_ar || pharmacy.name_en}`);
    }
  };

  const handleSavePharmacy = async () => {
    try {
      if (!pharmacyForm.name_ar || !pharmacyForm.name_en || !pharmacyForm.license_number || !pharmacyForm.phone || !pharmacyForm.address || !pharmacyForm.governorate_id || !pharmacyForm.region_id) {
        toast.error('يرجى إدخال جميع الحقول المطلوبة');
        return;
      }

      if (pharmacyForm.id) {
        const { error } = await supabase
          .from('pharmacies')
          .update({
            name_ar: pharmacyForm.name_ar,
            name_en: pharmacyForm.name_en,
            license_number: pharmacyForm.license_number,
            phone: pharmacyForm.phone,
            email: pharmacyForm.email || null,
            address: pharmacyForm.address,
            governorate_id: pharmacyForm.governorate_id,
            region_id: pharmacyForm.region_id,
            is_active: pharmacyForm.is_active,
            updated_at: new Date().toISOString(),
          })
          .eq('id', pharmacyForm.id);

        if (error) throw error;
        toast.success('تم تحديث الصيدلية بنجاح');
      } else {
        if (!pharmacyForm.user_id) {
          toast.error('يرجى اختيار مستخدم للصيدلية');
          return;
        }

        const { error } = await supabase
          .from('pharmacies')
          .insert({
            name_ar: pharmacyForm.name_ar,
            name_en: pharmacyForm.name_en,
            license_number: pharmacyForm.license_number,
            phone: pharmacyForm.phone,
            email: pharmacyForm.email || null,
            address: pharmacyForm.address,
            governorate_id: pharmacyForm.governorate_id,
            region_id: pharmacyForm.region_id,
            user_id: pharmacyForm.user_id,
            is_active: pharmacyForm.is_active,
          });

        if (error) throw error;
        toast.success('تم إضافة الصيدلية بنجاح');
      }
      setIsPharmacyModalOpen(false);
      setPharmacyForm({
        id: '',
        name_ar: '',
        name_en: '',
        license_number: '',
        phone: '',
        email: '',
        address: '',
        governorate_id: '',
        region_id: '',
        user_id: '',
        is_active: true,
      });
    } catch (error: any) {
      console.error('Error saving pharmacy:', error);
      toast.error(error?.message || 'تعذر حفظ الصيدلية');
    }
  };

  // Governorate & Region Handlers
  const handleSaveGovernorate = async () => {
    try {
      if (!governorateForm.name_ar || !governorateForm.name_en || !governorateForm.code) {
        toast.error('يرجى إدخال جميع الحقول المطلوبة');
        return;
      }

      if (governorateForm.id) {
        const { error } = await supabase
          .from('governorates')
          .update({
            name_ar: governorateForm.name_ar,
            name_en: governorateForm.name_en,
            code: governorateForm.code,
            is_active: governorateForm.is_active,
            updated_at: new Date().toISOString(),
          })
          
          .eq('id', governorateForm.id);
        if (error) throw error;
        toast.success('تم تحديث المحافظة بنجاح');
      } else {
        const { error } = await supabase
          .from('governorates')
          .insert({
            name_ar: governorateForm.name_ar,
            name_en: governorateForm.name_en,
            code: governorateForm.code,
            is_active: governorateForm.is_active,
          });
        if (error) throw error;
        toast.success('تم إضافة المحافظة بنجاح');
      }
      setIsGovernorateModalOpen(false);
      setGovernorateForm({ id: '', name_ar: '', name_en: '', code: '', is_active: true });
      fetchGovernorates();
    } catch (error: any) {
      console.error('Error saving governorate:', error);
      toast.error(error?.message || 'تعذر حفظ المحافظة');
    }
  };

   

  // Export Functions
  const handleExportReport = async (format: 'csv' | 'pdf' = 'csv') => {
    try {
      const exportData = {
        headers: ['رقم الطلب', 'الصيدلية', 'الحالة', 'المبلغ', 'تاريخ الإنشاء'],
        rows: orders.map(order => [
          order.order_number,
          order.pharmacies?.name_ar || order.pharmacies?.name_en || '—',
          order.status,
          order.total_amount || 0,
          formatDate(order.created_at),
        ]),
        title: 'تقرير الطلبات',
      };

      if (format === 'csv') {
        exportToCSV(exportData, 'orders_report');
        toast.success('تم تصدير التقرير إلى Excel');
      } else {
        await exportToPDF(exportData, 'orders_report');
        toast.success('تم تصدير التقرير إلى PDF');
      }
    } catch (error) {
      console.error('Error exporting report:', error);
      toast.error('تعذر تصدير التقرير');
    }
  };

  const handleExportActivityLog = async (format: 'csv' | 'pdf' = 'csv') => {
    try {
      const exportData = {
        headers: ['المستخدم', 'نوع النشاط', 'الوصف', 'التاريخ'],
        rows: activityLogs.map(log => [
          (log.profiles as any)?.full_name || '—',
          log.activity_type,
          log.action_description,
          formatDate(log.created_at),
        ]),
        title: 'سجل الأنشطة',
      };

      if (format === 'csv') {
        exportToCSV(exportData, 'activity_log');
        toast.success('تم تصدير سجل الأنشطة إلى Excel');
      } else {
        await exportToPDF(exportData, 'activity_log');
        toast.success('تم تصدير سجل الأنشطة إلى PDF');
      }
    } catch (error) {
      console.error('Error exporting activity log:', error);
      toast.error('تعذر تصدير سجل الأنشطة');
    }
  };

  const handleSubmitAddUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const emailInput = newUserEmail.trim();
    if (!emailInput) {
      toast.error('يرجى إدخال البريد الإلكتروني للمستخدم');
      return;
    }

    const email = emailInput.toLowerCase();
    if (!email) {
      toast.error('يرجى إدخال البريد الإلكتروني للمستخدم');
      return;
    }

    try {
      setAddUserLoading(true);

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .ilike('email', email)
        .maybeSingle();

      if (profileError) throw profileError;

      if (!profile) {
        toast.error('لم يتم العثور على مستخدم بهذا البريد. تأكد أن المستخدم قام بإنشاء حسابه أولاً.');
        return;
      }

      const fullName = newUserFullName.trim();
      if (fullName && fullName !== profile.full_name) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ full_name: fullName })
          .eq('id', profile.id);

        if (updateError) throw updateError;
      }

      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({ user_id: profile.id, role: newUserRole });

      if (roleError) {
        if ((roleError as any).code === '23505') {
          toast.error('المستخدم يمتلك هذه الصلاحية بالفعل');
        } else {
          throw roleError;
        }
        return;
      }

      toast.success('تمت إضافة المستخدم بنجاح');
      setIsAddUserModalOpen(false);
      resetAddUserForm();
      fetchUsers();
    } catch (error: any) {
      console.error('Error adding user:', error);
      toast.error(error?.message || 'تعذر إضافة المستخدم. حاول مرة أخرى.');
    } finally {
      setAddUserLoading(false);
    }
  };

  const getRoleColor = (role: AppRole) => {
    switch (role) {
      case 'admin':
        return 'bg-red-100 text-red-800';
      case 'supervisor':
        return 'bg-purple-100 text-purple-800';
      case 'warehouse_manager':
        return 'bg-blue-100 text-blue-800';
      case 'representative':
        return 'bg-green-100 text-green-800';
      case 'delivery':
        return 'bg-orange-100 text-orange-800';
      case 'pharmacy':
        return 'bg-teal-100 text-teal-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'inactive': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPricingColor = (pricing: string) => {
    switch (pricing) {
      case 'premium': return 'bg-purple-100 text-purple-800';
      case 'standard': return 'bg-blue-100 text-blue-800';
      case 'discount': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Panel</h1>
          <p className="text-gray-600">Manage users, permissions, and system analytics</p>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-8">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'dashboard'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setActiveTab('users')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'users'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                User Management
              </button>
              <button
                onClick={() => setActiveTab('pharmacies')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'pharmacies'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Pharmacy Management
              </button>
              <button
                onClick={() => setActiveTab('analytics')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'analytics'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Analytics & Reports
              </button>
              <button
                onClick={() => setActiveTab('roles')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'roles'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                إدارة الصلاحيات
              </button>
              <button
                onClick={() => setActiveTab('governorates')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'governorates'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                المحافظات والمناطق
              </button>
              <button
                onClick={() => setActiveTab('orders')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'orders'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                إدارة الطلبات
              </button>
              <button
                onClick={() => setActiveTab('activity')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'activity'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                سجل الأنشطة
              </button>
              <button
                onClick={() => setActiveTab('time-analytics')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'time-analytics'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                تحليلات الوقت
              </button>
            </nav>
          </div>

          {activeTab === 'dashboard' && (
            <div className="p-6">
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatsCard
                  title="إجمالي المستخدمين"
                  value={totalUsers.toString()}
                  icon={Users}
                  color="green"
                />
                <StatsCard
                  title="الصيدليات النشطة"
                  value={activePharmaciesCount.toString()}
                  icon={Building2}
                  color="blue"
                />
                <StatsCard
                  title="عدد الأدوار"
                  value={uniqueRolesCount.toString()}
                  icon={Shield}
                  color="purple"
                />
                <StatsCard
                  title="طلبات هذا الشهر"
                  value={currentMonthOrders.toString()}
                  icon={Package}
                  trend={
                    monthlyOrdersTrendValue !== null
                      ? {
                          value: Math.abs(monthlyOrdersTrendValue),
                          isPositive: monthlyOrdersTrendValue >= 0,
                        }
                      : undefined
                  }
                  color="orange"
                />
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">User Role Distribution</h3>
                  {roleDistribution.length === 0 ? (
                    <div className="flex items-center justify-center h-[300px] text-gray-500 text-sm">
                      لا توجد بيانات متاحة للأدوار
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={roleDistribution}
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {roleDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">مؤشرات فورية</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                      <span className="text-gray-600">الطلبات اليوم</span>
                      <span className="font-semibold text-green-600">{ordersToday}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                      <span className="text-gray-600">طلبات هذا الشهر</span>
                      <span className="font-semibold text-blue-600">{currentMonthOrders}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                      <span className="text-gray-600">إجمالي الإيرادات (٦ أشهر)</span>
                      <span className="font-semibold text-purple-600">
                        {totalRevenue.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                      <span className="text-gray-600">الصيدليات النشطة</span>
                      <span className="font-semibold text-orange-600">{activePharmaciesCount}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">User Management</h3>
                <button 
                  onClick={handleAddUser}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors flex items-center space-x-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add User</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                {usersLoading ? (
                  <div className="flex justify-center items-center py-16">
                    <Loader2 className="w-6 h-6 animate-spin text-green-600" />
                  </div>
                ) : users.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                    <Users className="w-12 h-12 text-gray-400 mb-3" />
                    <p className="font-medium">لا يوجد مستخدمون حتى الآن</p>
                    <p className="text-sm text-gray-400 mt-1">قم بإضافة مستخدم جديد عبر الزر أعلاه</p>
                  </div>
                ) : (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-medium text-gray-600">User</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">Roles</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">Status</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">Last Update</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-4 px-4">
                            <div>
                              <div className="font-medium text-gray-900">{user.name}</div>
                              <div className="text-sm text-gray-600">{user.email || 'بريد غير متوفر'}</div>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex flex-wrap gap-2">
                              {user.roles.length === 0 ? (
                                <span className="text-xs text-gray-500">لا توجد صلاحيات</span>
                              ) : (
                                user.roles.map((role) => (
                                  <span
                                    key={role}
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleColor(role)}`}
                                  >
                                    {roleLabels[role]}
                                  </span>
                                ))
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(user.status)}`}>
                              {user.status === 'active' ? 'نشط' : 'بانتظار التفعيل'}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-gray-600">{user.lastLogin}</td>
                          <td className="py-4 px-4">
                            <div className="flex space-x-2">
                              <button 
                                onClick={() => handleViewUser(user.id)}
                                className="text-blue-600 hover:text-blue-700 p-1 rounded hover:bg-blue-50"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleEditUser(user.id)}
                                className="text-green-600 hover:text-green-700 p-1 rounded hover:bg-green-50"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleDeleteUser(user.id)}
                                className="text-red-600 hover:text-red-700 p-1 rounded hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {isAddUserModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
                  <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
                    <form onSubmit={handleSubmitAddUser}>
                      <div className="p-6 border-b border-gray-200">
                        <h4 className="text-lg font-semibold text-gray-900">إضافة مستخدم</h4>
                        <p className="text-sm text-gray-500 mt-1">
                          أدخل بريد المستخدم الذي قام بالتسجيل مسبقاً وحدد الصلاحية التي ترغب بمنحها.
                        </p>
                      </div>
                      <div className="p-6 space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">البريد الإلكتروني</label>
                          <input
                            type="email"
                            value={newUserEmail}
                            onChange={(event) => setNewUserEmail(event.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="example@domain.com"
                            required
                            list="existing-profiles"
                          />
                          <datalist id="existing-profiles">
                            {allProfiles
                              .filter((profile) => profile.email)
                              .map((profile) => (
                                <option
                                  key={profile.id}
                                  value={profile.email as string}
                                >
                                  {profile.full_name || profile.email}
                                </option>
                              ))}
                          </datalist>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">الاسم الكامل (اختياري)</label>
                          <input
                            type="text"
                            value={newUserFullName}
                            onChange={(event) => setNewUserFullName(event.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="اسم المستخدم"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">الصلاحية</label>
                          <select
                            value={newUserRole}
                            onChange={(event) => setNewUserRole(event.target.value as AppRole)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                          >
                            {roleOptions.map((role) => (
                              <option key={role} value={role}>
                                {roleLabels[role]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddUserModalOpen(false);
                            resetAddUserForm();
                          }}
                          className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100"
                          disabled={addUserLoading}
                        >
                          إلغاء
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-700 flex items-center gap-2 disabled:opacity-70"
                          disabled={addUserLoading}
                        >
                          {addUserLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                          إضافة مستخدم
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'pharmacies' && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">إدارة الصيدليات</h3>
                  <p className="text-sm text-gray-600 mt-1">إدارة جميع الصيدليات في النظام</p>
                </div>
                <button 
                  onClick={handleAddPharmacy}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة صيدلية</span>
                </button>
              </div>

              {pharmaciesLoading ? (
                <div className="flex justify-center items-center py-16">
                  <Loader2 className="w-6 h-6 animate-spin text-green-600" />
                </div>
              ) : pharmacies.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                  <Building2 className="w-12 h-12 text-gray-400 mb-3" />
                  <p className="font-medium">لا توجد صيدليات حتى الآن</p>
                  <p className="text-sm text-gray-400 mt-1">قم بإضافة صيدلية جديدة عبر الزر أعلاه</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-medium text-gray-600">الصيدلية</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">المالك</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">الهاتف</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">العنوان</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">المحافظة</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">الحالة</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pharmacies.map((pharmacy) => (
                        <tr key={pharmacy.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-4 px-4">
                            <div className="font-medium text-gray-900">{pharmacy.name_ar || pharmacy.name_en}</div>
                            <div className="text-xs text-gray-500">{pharmacy.license_number}</div>
                          </td>
                          <td className="py-4 px-4 text-gray-600">
                            {pharmacy.profiles?.full_name || '—'}
                          </td>
                          <td className="py-4 px-4 text-gray-600">{pharmacy.phone}</td>
                          <td className="py-4 px-4 text-gray-600 text-sm">{pharmacy.address}</td>
                          <td className="py-4 px-4 text-gray-600 text-sm">
                            {pharmacy.governorates?.name_ar || pharmacy.governorates?.name_en || '—'}
                          </td>
                          <td className="py-4 px-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(pharmacy.is_active ? 'active' : 'inactive')}`}>
                              {pharmacy.is_active ? 'نشط' : 'غير نشط'}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex space-x-2">
                              <button 
                                onClick={() => handleViewPharmacy(pharmacy.id)}
                                className="text-blue-600 hover:text-blue-700 p-1 rounded hover:bg-blue-50"
                                title="عرض"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleEditPharmacy(pharmacy.id)}
                                className="text-green-600 hover:text-green-700 p-1 rounded hover:bg-green-50"
                                title="تعديل"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleDeletePharmacy(pharmacy.id)}
                                className="text-red-600 hover:text-red-700 p-1 rounded hover:bg-red-50"
                                title="حذف"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Analytics & Reports</h3>
                <div className="flex space-x-2">
                  <select className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent">
                    <option>Last 6 months</option>
                    <option>Last year</option>
                    <option>All time</option>
                  </select>
                  <button 
                    onClick={() => handleExportReport('csv')}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
                  >
                    Export Report
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                  <h4 className="text-md font-semibold text-gray-900 mb-4">Monthly Orders</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={analyticsData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="orders" fill="#10b981" radius={4} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                  <h4 className="text-md font-semibold text-gray-900 mb-4">Revenue Growth</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={analyticsData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#3b82f6" radius={4} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Key Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <BarChart3 className="w-5 h-5 text-green-600" />
                    </div>
                    <h4 className="font-semibold text-gray-900">Performance Metrics</h4>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Order Fulfillment Rate</span>
                      <span className="font-medium text-green-600">98.5%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Average Delivery Time</span>
                      <span className="font-medium text-blue-600">2.3 days</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Customer Satisfaction</span>
                      <span className="font-medium text-purple-600">4.8/5</span>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Package className="w-5 h-5 text-blue-600" />
                    </div>
                    <h4 className="font-semibold text-gray-900">Inventory Insights</h4>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total SKUs</span>
                      <span className="font-medium text-green-600">2,847</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Low Stock Items</span>
                      <span className="font-medium text-red-600">23</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Turnover Rate</span>
                      <span className="font-medium text-blue-600">12.3x</span>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Users className="w-5 h-5 text-purple-600" />
                    </div>
                    <h4 className="font-semibold text-gray-900">User Activity</h4>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Daily Active Users</span>
                      <span className="font-medium text-green-600">156</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">New Registrations</span>
                      <span className="font-medium text-blue-600">12 today</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Session Duration</span>
                      <span className="font-medium text-purple-600">24 min</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'roles' && (
            <div className="p-6">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">إدارة صلاحيات المستخدمين</h3>
                <p className="text-gray-600">قم بإضافة أو إزالة صلاحيات المستخدمين في النظام</p>
              </div>
              <RoleManager />
            </div>
          )}

          {activeTab === 'governorates' && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">إدارة المحافظات والمناطق</h3>
                  <p className="text-sm text-gray-600 mt-1">قم بإدارة المحافظات والمناطق وتوزيعها</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setGovernorateForm({ id: '', name_ar: '', name_en: '', code: '', is_active: true });
                      setIsGovernorateModalOpen(true);
                    }}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    إضافة محافظة
                  </button>
                  <button
                    onClick={() => {
                      setRegionForm({ id: '', name_ar: '', name_en: '', code: '', governorate_id: '', is_active: true });
                      setIsRegionModalOpen(true);
                    }}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    إضافة منطقة
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                  <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <MapPin className="w-5 h-5" />
                    المحافظات ({governorates.length})
                  </h4>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {governorates.map((gov) => (
                      <div key={gov.id} className="bg-white p-3 rounded-lg border border-gray-200 flex items-center justify-between">
                        <div>
                          <div className="font-medium text-gray-900">{gov.name_ar}</div>
                          <div className="text-sm text-gray-500">{gov.name_en} - {gov.code}</div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setGovernorateForm(gov);
                              setIsGovernorateModalOpen(true);
                            }}
                            className="text-blue-600 hover:text-blue-700 p-1"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                  <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <MapPin className="w-5 h-5" />
                    المناطق ({regions.length})
                  </h4>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {regions.map((region) => {
                      const gov = governorates.find(g => g.id === region.governorate_id);
                      return (
                        <div key={region.id} className="bg-white p-3 rounded-lg border border-gray-200 flex items-center justify-between">
                          <div>
                            <div className="font-medium text-gray-900">{region.name_ar}</div>
                            <div className="text-sm text-gray-500">{region.name_en} - {region.code}</div>
                            <div className="text-xs text-gray-400">{gov?.name_ar || '—'}</div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setRegionForm(region);
                                setIsRegionModalOpen(true);
                              }}
                              className="text-blue-600 hover:text-blue-700 p-1"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">إدارة الطلبات</h3>
                  <p className="text-sm text-gray-600 mt-1">تتبع وإدارة جميع الطلبات في النظام</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleExportReport('csv')}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    تصدير Excel
                  </button>
                  <button
                    onClick={() => handleExportReport('pdf')}
                    className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    تصدير PDF
                  </button>
                </div>
              </div>

              <div className="mb-4 flex gap-2">
                <select
                  value={orderFilter.status || ''}
                  onChange={(e) => setOrderFilter({ ...orderFilter, status: e.target.value || undefined })}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="">جميع الحالات</option>
                  <option value="pending">قيد الانتظار</option>
                  <option value="under_review">قيد المراجعة</option>
                  <option value="approved">موافق عليه</option>
                  <option value="preparing">قيد التحضير</option>
                  <option value="ready_for_delivery">جاهز للتوصيل</option>
                  <option value="out_for_delivery">قيد التوصيل</option>
                  <option value="delivered">تم التسليم</option>
                </select>
                <input
                  type="date"
                  value={orderFilter.dateFrom || ''}
                  onChange={(e) => setOrderFilter({ ...orderFilter, dateFrom: e.target.value || undefined })}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  placeholder="من تاريخ"
                />
                <input
                  type="date"
                  value={orderFilter.dateTo || ''}
                  onChange={(e) => setOrderFilter({ ...orderFilter, dateTo: e.target.value || undefined })}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  placeholder="إلى تاريخ"
                />
              </div>

              <div className="overflow-x-auto">
                {ordersLoading ? (
                  <div className="flex justify-center items-center py-16">
                    <Loader2 className="w-6 h-6 animate-spin text-green-600" />
                  </div>
                ) : (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-medium text-gray-600">رقم الطلب</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">الصيدلية</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">الحالة</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">المبلغ</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">تاريخ الإنشاء</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders
                        .filter(order => {
                          if (orderFilter.status && order.status !== orderFilter.status) return false;
                          if (orderFilter.dateFrom && new Date(order.created_at) < new Date(orderFilter.dateFrom)) return false;
                          if (orderFilter.dateTo && new Date(order.created_at) > new Date(orderFilter.dateTo)) return false;
                          return true;
                        })
                        .map((order) => (
                          <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-4 px-4 font-medium text-gray-900">{order.order_number}</td>
                            <td className="py-4 px-4 text-gray-600">{order.pharmacies?.name_ar || order.pharmacies?.name_en || '—'}</td>
                            <td className="py-4 px-4">
                              <OrderStatusBadge status={order.status} />
                            </td>
                            <td className="py-4 px-4 font-medium text-gray-900">${order.total_amount?.toFixed(2) || '0.00'}</td>
                            <td className="py-4 px-4 text-gray-600">{formatDate(order.created_at)}</td>
                            <td className="py-4 px-4">
                              <button
                                onClick={() => toast.info(`Viewing order ${order.order_number}`)}
                                className="text-blue-600 hover:text-blue-700 p-1"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">سجل الأنشطة</h3>
                  <p className="text-sm text-gray-600 mt-1">تتبع جميع الأنشطة في النظام</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setActivityFilter({});
                      fetchActivityLogs();
                    }}
                    className="bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-700 flex items-center gap-2"
                  >
                    <Filter className="w-4 h-4" />
                    إعادة تعيين
                  </button>
                  <button
                    onClick={() => handleExportActivityLog('csv')}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    تصدير Excel
                  </button>
                  <button
                    onClick={() => handleExportActivityLog('pdf')}
                    className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    تصدير PDF
                  </button>
                </div>
              </div>

              <div className="mb-4 flex gap-2">
                <select
                  value={activityFilter.type || ''}
                  onChange={(e) => {
                    setActivityFilter({ ...activityFilter, type: e.target.value || undefined });
                    setTimeout(() => fetchActivityLogs(), 100);
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="">جميع الأنواع</option>
                  <option value="login">تسجيل الدخول</option>
                  <option value="order_created">إنشاء طلب</option>
                  <option value="order_updated">تحديث طلب</option>
                  <option value="order_status_changed">تغيير حالة الطلب</option>
                  <option value="user_created">إنشاء مستخدم</option>
                  <option value="user_updated">تحديث مستخدم</option>
                </select>
                <input
                  type="date"
                  value={activityFilter.dateFrom || ''}
                  onChange={(e) => {
                    setActivityFilter({ ...activityFilter, dateFrom: e.target.value || undefined });
                    setTimeout(() => fetchActivityLogs(), 100);
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
                <input
                  type="date"
                  value={activityFilter.dateTo || ''}
                  onChange={(e) => {
                    setActivityFilter({ ...activityFilter, dateTo: e.target.value || undefined });
                    setTimeout(() => fetchActivityLogs(), 100);
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              <div className="overflow-x-auto">
                {activityLoading ? (
                  <div className="flex justify-center items-center py-16">
                    <Loader2 className="w-6 h-6 animate-spin text-green-600" />
                  </div>
                ) : (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-medium text-gray-600">المستخدم</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">نوع النشاط</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">الوصف</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-600">التاريخ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activityLogs.map((log) => (
                        <tr key={log.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-4 px-4 text-gray-900">{(log.profiles as any)?.full_name || '—'}</td>
                          <td className="py-4 px-4">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              {log.activity_type}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-gray-600">{log.action_description}</td>
                          <td className="py-4 px-4 text-gray-600">{formatDate(log.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {activeTab === 'time-analytics' && (
            <div className="p-6">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900">تحليلات الوقت والأداء</h3>
                <p className="text-sm text-gray-600 mt-1">تحليل أوقات معالجة الطلبات في كل مرحلة</p>
              </div>

              {timeAnalytics ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                        <Clock className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">متوسط وقت المراجعة</h4>
                        <p className="text-sm text-gray-600">من بداية المراجعة حتى الموافقة</p>
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-blue-600">
                      {formatDuration(Math.round(timeAnalytics.avgReviewTime))}
                    </div>
                    <div className="text-sm text-gray-600 mt-2">
                      {timeAnalytics.reviewCount} طلب تم تحليله
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                        <Package className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">متوسط وقت التحضير</h4>
                        <p className="text-sm text-gray-600">من بداية التحضير حتى الجاهزية</p>
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-purple-600">
                      {formatDuration(Math.round(timeAnalytics.avgPrepTime))}
                    </div>
                    <div className="text-sm text-gray-600 mt-2">
                      {timeAnalytics.prepCount} طلب تم تحضيره
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                        <Activity className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">متوسط وقت التوصيل</h4>
                        <p className="text-sm text-gray-600">من الاستلام حتى التسليم</p>
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-green-600">
                      {formatDuration(Math.round(timeAnalytics.avgDeliveryTime))}
                    </div>
                    <div className="text-sm text-gray-600 mt-2">
                      {timeAnalytics.deliveryCount} طلب تم توصيله
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center items-center py-16">
                  <Loader2 className="w-6 h-6 animate-spin text-green-600" />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Governorate Modal */}
      {isGovernorateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={() => setIsGovernorateModalOpen(false)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-200">
              <h4 className="text-lg font-semibold text-gray-900">
                {governorateForm.id ? 'تعديل المحافظة' : 'إضافة محافظة جديدة'}
              </h4>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الاسم (عربي)</label>
                <input
                  type="text"
                  value={governorateForm.name_ar}
                  onChange={(e) => setGovernorateForm({ ...governorateForm, name_ar: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الاسم (إنجليزي)</label>
                <input
                  type="text"
                  value={governorateForm.name_en}
                  onChange={(e) => setGovernorateForm({ ...governorateForm, name_en: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الكود</label>
                <input
                  type="text"
                  value={governorateForm.code}
                  onChange={(e) => setGovernorateForm({ ...governorateForm, code: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={governorateForm.is_active}
                  onChange={(e) => setGovernorateForm({ ...governorateForm, is_active: e.target.checked })}
                  className="w-4 h-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                />
                <label className="text-sm text-gray-700">نشط</label>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <button
                onClick={() => setIsGovernorateModalOpen(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
              >
                إلغاء
              </button>
              <button
                onClick={handleSaveGovernorate}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-700 transition-colors"
              >
                حفظ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Region Modal */}
      {isRegionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={() => setIsRegionModalOpen(false)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-200">
              <h4 className="text-lg font-semibold text-gray-900">
                {regionForm.id ? 'تعديل المنطقة' : 'إضافة منطقة جديدة'}
              </h4>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">المحافظة</label>
                <select
                  value={regionForm.governorate_id}
                  onChange={(e) => setRegionForm({ ...regionForm, governorate_id: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                >
                  <option value="">اختر المحافظة</option>
                  {governorates.map((gov) => (
                    <option key={gov.id} value={gov.id}>
                      {gov.name_ar}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الاسم (عربي)</label>
                <input
                  type="text"
                  value={regionForm.name_ar}
                  onChange={(e) => setRegionForm({ ...regionForm, name_ar: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الاسم (إنجليزي)</label>
                <input
                  type="text"
                  value={regionForm.name_en}
                  onChange={(e) => setRegionForm({ ...regionForm, name_en: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الكود</label>
                <input
                  type="text"
                  value={regionForm.code}
                  onChange={(e) => setRegionForm({ ...regionForm, code: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={regionForm.is_active}
                  onChange={(e) => setRegionForm({ ...regionForm, is_active: e.target.checked })}
                  className="w-4 h-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                />
                <label className="text-sm text-gray-700">نشط</label>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <button
                onClick={() => setIsRegionModalOpen(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
              >
                إلغاء
              </button>
              <button
                onClick={handleSaveRegion}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-700 transition-colors"
              >
                حفظ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pharmacy Modal */}
      {isPharmacyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 overflow-y-auto py-8" onClick={() => setIsPharmacyModalOpen(false)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl my-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-200">
              <h4 className="text-lg font-semibold text-gray-900">
                {pharmacyForm.id ? 'تعديل الصيدلية' : 'إضافة صيدلية جديدة'}
              </h4>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الاسم (عربي) *</label>
                  <input
                    type="text"
                    value={pharmacyForm.name_ar}
                    onChange={(e) => setPharmacyForm({ ...pharmacyForm, name_ar: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الاسم (إنجليزي) *</label>
                  <input
                    type="text"
                    value={pharmacyForm.name_en}
                    onChange={(e) => setPharmacyForm({ ...pharmacyForm, name_en: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">رقم الترخيص *</label>
                  <input
                    type="text"
                    value={pharmacyForm.license_number}
                    onChange={(e) => setPharmacyForm({ ...pharmacyForm, license_number: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الهاتف *</label>
                  <input
                    type="tel"
                    value={pharmacyForm.phone}
                    onChange={(e) => setPharmacyForm({ ...pharmacyForm, phone: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">البريد الإلكتروني</label>
                  <input
                    type="email"
                    value={pharmacyForm.email}
                    onChange={(e) => setPharmacyForm({ ...pharmacyForm, email: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">المستخدم *</label>
                  <select
                    value={pharmacyForm.user_id}
                    onChange={(e) => setPharmacyForm({ ...pharmacyForm, user_id: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    required={!pharmacyForm.id}
                  >
                    <option value="">اختر مستخدم</option>
                    {allProfiles.map((profile) => (
                      <option key={profile.id} value={profile.id}>
                        {profile.full_name || profile.email || profile.id.slice(0, 8)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">المحافظة *</label>
                  <select
                    value={pharmacyForm.governorate_id}
                    onChange={(e) => setPharmacyForm({ ...pharmacyForm, governorate_id: e.target.value, region_id: '' })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    required
                  >
                    <option value="">اختر المحافظة</option>
                    {governorates.map((gov) => (
                      <option key={gov.id} value={gov.id}>
                        {gov.name_ar}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">المنطقة *</label>
                  <select
                    value={pharmacyForm.region_id}
                    onChange={(e) => setPharmacyForm({ ...pharmacyForm, region_id: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    required
                    disabled={!pharmacyForm.governorate_id}
                  >
                    <option value="">اختر المنطقة</option>
                    {regions
                      .filter((r) => r.governorate_id === pharmacyForm.governorate_id)
                      .map((region) => (
                        <option key={region.id} value={region.id}>
                          {region.name_ar}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">العنوان *</label>
                <textarea
                  value={pharmacyForm.address}
                  onChange={(e) => setPharmacyForm({ ...pharmacyForm, address: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  rows={3}
                  required
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={pharmacyForm.is_active}
                  onChange={(e) => setPharmacyForm({ ...pharmacyForm, is_active: e.target.checked })}
                  className="w-4 h-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                />
                <label className="text-sm text-gray-700">نشط</label>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <button
                onClick={() => setIsPharmacyModalOpen(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
              >
                إلغاء
              </button>
              <button
                onClick={handleSavePharmacy}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-700 transition-colors"
              >
                حفظ
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Admin;