import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Package,
  Plus,
  Edit,
  Trash2,
  MapPin,
  Users,
  Warehouse as WarehouseIcon,
  Search,
  Clock,
  Truck,
  Play,
  CheckCircle,
  Loader2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useWarehouses } from '@/hooks/useWarehouses';
import { useProducts } from '@/hooks/useProducts';
import { useOrders } from '@/hooks/useOrders';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import OrderStatusBadge from '@/components/OrderStatusBadge';
import { formatDate, formatDuration, getTimeDifference } from '@/utils/exportUtils';
import type { Database } from '@/integrations/supabase/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

interface Option {
  id: string;
  name: string;
  governorate_id?: string | null;
}

const formInitialState = {
  id: null as string | null,
  name_en: '',
  name_ar: '',
  code: '',
  address: '',
  phone: '',
  email: '',
  capacity: '',
  governorate_id: '',
  region_id: '',
  manager_id: '',
  latitude: '',
  longitude: '',
};

const Warehouses: React.FC = () => {
  const { warehouses, loading: warehousesLoading, error: warehousesError } = useWarehouses();
  const { products, loading: productsLoading } = useProducts();
  const { orders, loading: ordersLoading, updateOrderStatus } = useOrders();
  const { user } = useAuth();

  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'warehouse-info' | 'orders' | 'inventory'>('warehouse-info');
  const [isWarehouseModalOpen, setIsWarehouseModalOpen] = useState(false);
  const [warehouseForm, setWarehouseForm] = useState(formInitialState);
  const [savingWarehouse, setSavingWarehouse] = useState(false);
  const [governorates, setGovernorates] = useState<Option[]>([]);
  const [regions, setRegions] = useState<Option[]>([]);
  const [managers, setManagers] = useState<Option[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [drivers, setDrivers] = useState<Option[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<string>('');

  const selectedWarehouse = useMemo(
    () => warehouses.find((warehouse) => warehouse.id === selectedWarehouseId) ?? null,
    [warehouses, selectedWarehouseId],
  );

  // Filter orders for selected warehouse
  const warehouseOrders = useMemo(() => {
    if (!selectedWarehouseId) return [];
    return orders.filter(order => order.warehouse_id === selectedWarehouseId);
  }, [orders, selectedWarehouseId]);

  // Handle order actions
  const handleStartPreparation = async (orderId: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({
          status: 'preparing',
          preparing_started_at: new Date().toISOString(),
          warehouse_id: selectedWarehouseId,
        })
        .eq('id', orderId);

      if (error) throw error;
      toast.success('تم بدء تحضير الطلب');
    } catch (error: any) {
      console.error('Error starting preparation:', error);
      toast.error(error?.message || 'تعذر بدء التحضير');
    }
  };

  const handleFinishPreparation = async (orderId: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({
          status: 'ready_for_delivery',
          ready_at: new Date().toISOString(),
        })
        .eq('id', orderId);

      if (error) throw error;
      toast.success('تم إنهاء تحضير الطلب');
    } catch (error: any) {
      console.error('Error finishing preparation:', error);
      toast.error(error?.message || 'تعذر إنهاء التحضير');
    }
  };

  const handleAssignDriver = async (orderId: string) => {
    if (!selectedDriver) {
      toast.error('يرجى اختيار سائق');
      return;
    }

    try {
      const { error } = await supabase
        .from('orders')
        .update({
          driver_id: selectedDriver,
        })
        .eq('id', orderId);

      if (error) throw error;
      toast.success('تم تعيين السائق بنجاح');
      setSelectedDriver('');
    } catch (error: any) {
      console.error('Error assigning driver:', error);
      toast.error(error?.message || 'تعذر تعيين السائق');
    }
  };

  const filteredRegions = useMemo(() => {
    if (!warehouseForm.governorate_id) return regions;
    return regions.filter((region) => region.governorate_id === warehouseForm.governorate_id);
  }, [regions, warehouseForm.governorate_id]);

  const filteredProducts = useMemo(() => {
    const keyword = productSearch.trim().toLowerCase();
    if (!keyword) return products.slice(0, 15);
    return products
      .filter(
        (product) =>
          product.name_en.toLowerCase().includes(keyword) ||
          product.name_ar.toLowerCase().includes(keyword) ||
          product.sku.toLowerCase().includes(keyword),
      )
      .slice(0, 20);
  }, [products, productSearch]);

  useEffect(() => {
    if (!warehousesLoading && warehouses.length > 0 && !selectedWarehouseId) {
      setSelectedWarehouseId(warehouses[0].id);
    }
  }, [warehouses, warehousesLoading, selectedWarehouseId]);

  // Fetch drivers
  useEffect(() => {
    const fetchDrivers = async () => {
      try {
        const { data: driverRoles, error } = await supabase
          .from('user_roles')
          .select('user_id')
          .in('role', ['driver', 'delivery']);

        if (error) throw error;

        const driverIds = (driverRoles || []).map((role) => role.user_id);
        if (driverIds.length === 0) {
          setDrivers([]);
          return;
        }

        const { data: driverProfiles, error: profileError } = await supabase
          .from('profiles')
          .select('id, full_name, phone')
          .in('id', driverIds)
          .order('full_name', { ascending: true });

        if (profileError) throw profileError;

        setDrivers(
          (driverProfiles || []).map((profile) => ({
            id: profile.id,
            name: profile.full_name || profile.phone || profile.id.slice(0, 8),
          })),
        );
      } catch (error) {
        console.error('Error loading drivers:', error);
      }
    };

    fetchDrivers();
  }, []);

  useEffect(() => {
    const fetchSupportingData = async () => {
      try {
        const [{ data: governorateRows, error: govError }, { data: regionRows, error: regionError }] =
          await Promise.all([
            supabase
              .from('governorates')
              .select('id, name_en, name_ar')
              .eq('is_active', true)
              .order('name_en', { ascending: true }),
            supabase
              .from('regions')
              .select('id, name_en, name_ar, governorate_id')
              .eq('is_active', true)
              .order('name_en', { ascending: true }),
          ]);

        if (govError) throw govError;
        if (regionError) throw regionError;

        setGovernorates(
          (governorateRows ?? []).map((row) => ({
            id: row.id,
            name: row.name_ar || row.name_en,
          })),
        );

        setRegions(
          (regionRows ?? []).map((row) => ({
            id: row.id,
            name: row.name_ar || row.name_en,
            governorate_id: row.governorate_id,
          })),
        );
      } catch (error) {
        console.error('Error loading governorates/regions:', error);
        toast.error('تعذر تحميل بيانات المحافظات والمناطق');
      }
    };

    const fetchManagers = async () => {
      try {
        const { data: managerRoles, error: managerError } = await supabase
          .from('user_roles')
          .select('user_id')
          .eq('role', 'warehouse_manager');

        if (managerError) throw managerError;

        const managerIds = (managerRoles ?? []).map((role) => role.user_id);
        if (managerIds.length === 0) {
          setManagers([]);
          return;
        }

        const { data: managerProfiles, error: profileError } = await supabase
          .from('profiles')
          .select('id, full_name, phone')
          .in('id', managerIds)
          .order('full_name', { ascending: true });

        if (profileError) throw profileError;

        setManagers(
          (managerProfiles ?? []).map((profile) => ({
            id: profile.id,
            name: profile.full_name || profile.phone || profile.id.slice(0, 8),
          })),
        );
      } catch (error) {
        console.error('Error loading managers:', error);
        toast.error('تعذر تحميل مديري المستودعات');
      }
    };

    fetchSupportingData();
    fetchManagers();
  }, []);

  const openAddWarehouseModal = () => {
    setWarehouseForm(formInitialState);
    setIsWarehouseModalOpen(true);
  };

  const openEditWarehouseModal = (warehouseId: string) => {
    const warehouse = warehouses.find((item) => item.id === warehouseId);
    if (!warehouse) return;

    setWarehouseForm({
      id: warehouse.id,
      name_en: warehouse.name_en,
      name_ar: warehouse.name_ar,
      code: warehouse.code,
      address: warehouse.address,
      phone: warehouse.phone,
      email: warehouse.email ?? '',
      capacity: warehouse.capacity?.toString() ?? '',
      governorate_id: warehouse.governorate_id ?? '',
      region_id: warehouse.region_id ?? '',
      manager_id: warehouse.manager_id ?? '',
      latitude: warehouse.latitude?.toString() ?? '',
      longitude: warehouse.longitude?.toString() ?? '',
    });
    setIsWarehouseModalOpen(true);
  };

  const handleDeleteWarehouse = async (warehouseId: string) => {
    const warehouse = warehouses.find((item) => item.id === warehouseId);
    if (!warehouse) return;

    const confirmed = window.confirm(`هل أنت متأكد من حذف المستودع ${warehouse.name_en}?`);
    if (!confirmed) return;

    const toastId = toast.loading('جاري حذف المستودع...');
    try {
      const { error } = await supabase.from('warehouses').delete().eq('id', warehouseId);
      if (error) throw error;

      toast.update(toastId, { type: 'success', render: 'تم حذف المستودع بنجاح', isLoading: false, autoClose: 2000 });
      if (selectedWarehouseId === warehouseId) {
        setSelectedWarehouseId(null);
      }
    } catch (error) {
      console.error('Error deleting warehouse:', error);
      toast.update(toastId, {
        type: 'error',
        render: 'تعذر حذف المستودع. حاول مرة أخرى.',
        isLoading: false,
        autoClose: 2500,
      });
    }
  };

  const handleWarehouseFormChange = (field: keyof typeof warehouseForm, value: string) => {
    setWarehouseForm((prev) => ({
      ...prev,
      [field]: value,
      ...(field === 'governorate_id' ? { region_id: '' } : {}),
    }));
  };

  const handleSubmitWarehouse = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingWarehouse(true);

    const payload = {
      name_en: warehouseForm.name_en.trim(),
      name_ar: warehouseForm.name_ar.trim(),
      code: warehouseForm.code.trim(),
      address: warehouseForm.address.trim(),
      phone: warehouseForm.phone.trim(),
      email: warehouseForm.email.trim() || null,
      governorate_id: warehouseForm.governorate_id || null,
      region_id: warehouseForm.region_id || null,
      manager_id: warehouseForm.manager_id || null,
      capacity: warehouseForm.capacity ? Number(warehouseForm.capacity) : null,
      latitude: warehouseForm.latitude ? Number(warehouseForm.latitude) : null,
      longitude: warehouseForm.longitude ? Number(warehouseForm.longitude) : null,
    };

    const isUpdating = Boolean(warehouseForm.id);
    const toastId = toast.loading(isUpdating ? 'جاري تحديث المستودع...' : 'جاري إنشاء المستودع...');

    try {
      if (!payload.name_en || !payload.code) {
        throw new Error('يرجى إدخال الإسم والكود');
      }

      if (isUpdating && warehouseForm.id) {
        const { error } = await supabase.from('warehouses').update(payload).eq('id', warehouseForm.id);
        if (error) throw error;
        toast.update(toastId, { type: 'success', render: 'تم تحديث المستودع بنجاح', isLoading: false, autoClose: 2000 });
      } else {
        const { data, error } = await supabase.from('warehouses').insert(payload).select('id').single();
        if (error) throw error;
        if (data?.id) {
          setSelectedWarehouseId(data.id);
        }
        toast.update(toastId, { type: 'success', render: 'تم إضافة مستودع جديد', isLoading: false, autoClose: 2000 });
      }

      setIsWarehouseModalOpen(false);
      setWarehouseForm(formInitialState);
    } catch (error) {
      console.error('Error saving warehouse:', error);
      const message = error instanceof Error ? error.message : 'تعذر حفظ المستودع';
      toast.update(toastId, {
        type: 'error',
        render: message,
        isLoading: false,
        autoClose: 2500,
      });
    } finally {
      setSavingWarehouse(false);
    }
  };

  if (warehousesLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex items-center gap-3 text-gray-600">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-green-500 border-t-transparent" />
          <span className="text-sm font-medium">جاري تحميل بيانات المستودعات...</span>
        </div>
      </div>
    );
  }

  if (warehousesError) {
    return (
      <div className="max-w-2xl mx-auto py-24 text-center">
        <WarehouseIcon className="w-14 h-14 text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">تعذر تحميل المستودعات</h2>
        <p className="text-gray-600">{warehousesError}</p>
        <Button className="mt-6" onClick={() => window.location.reload()}>
          إعادة المحاولة
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">إدارة المستودعات</h1>
          <p className="text-gray-600">قُم بإدارة المستودعات وربطها بالمناطق والمديرين وتتبع المخزون.</p>
        </div>
        <Button onClick={openAddWarehouseModal} className="gap-2">
          <Plus className="w-4 h-4" />
          إضافة مستودع
        </Button>
      </div>

      {warehouses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 bg-white p-12 text-center">
          <Building2 className="w-14 h-14 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">لا توجد مستودعات بعد</h3>
          <p className="text-gray-600 mb-4">
            ابدأ بإضافة أول مستودع لربطه بالمناطق والمديرين ومتابعة المخزون.
          </p>
          <Button onClick={openAddWarehouseModal} variant="outline">
            إضافة مستودع جديد
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900">قائمة المستودعات</h2>
                <p className="text-sm text-gray-500 mt-1">
                  اختر مستودعاً لعرض التفاصيل وإدارة المعلومات الخاصة به.
                </p>
              </div>
              <div className="p-4 space-y-3">
                {warehouses.map((warehouse) => (
                  <button
                    key={warehouse.id}
                    onClick={() => setSelectedWarehouseId(warehouse.id)}
                    className={`w-full text-left rounded-lg border p-4 transition-colors ${
                      selectedWarehouseId === warehouse.id
                        ? 'border-green-300 bg-green-50'
                        : 'border-gray-200 hover:border-green-200 hover:bg-green-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">{warehouse.name_ar || warehouse.name_en}</h3>
                        <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                          <MapPin className="w-3 h-3" />
                          <span>{warehouse.address}</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-xs font-medium">
                          <span className="text-gray-600">الطاقة التخزينية</span>
                          <span
                            className={
                              warehouse.capacity && warehouse.capacity > 80
                                ? 'text-red-600'
                                : warehouse.capacity && warehouse.capacity > 60
                                ? 'text-yellow-600'
                                : 'text-green-600'
                            }
                          >
                            {warehouse.capacity ? `${warehouse.capacity}%` : 'غير محدد'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            {selectedWarehouse ? (
              <>
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900">
                        {selectedWarehouse.name_ar || selectedWarehouse.name_en}
                      </h2>
                      <div className="mt-3 grid grid-cols-1 gap-3 text-sm text-gray-600 sm:grid-cols-2">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          <span>{selectedWarehouse.address || 'لا يوجد عنوان مسجل'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          <span>
                            {selectedWarehouse.profiles?.full_name ||
                              managers.find((m) => m.id === selectedWarehouse.manager_id)?.name ||
                              'لا يوجد مدير محدد'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Package className="w-4 h-4" />
                          <span>الكود: {selectedWarehouse.code}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4" />
                          <span>
                            الطاقة المستخدمة:{' '}
                            {selectedWarehouse.capacity ? `${selectedWarehouse.capacity}%` : 'غير محدد'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => openEditWarehouseModal(selectedWarehouse.id)}
                        title="تعديل المستودع"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="text-red-600 hover:text-red-700"
                        onClick={() => handleDeleteWarehouse(selectedWarehouse.id)}
                        title="حذف المستودع"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Tabs */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                  <div className="border-b border-gray-200">
                    <nav className="flex space-x-8 px-6">
                      <button
                        onClick={() => setActiveTab('warehouse-info')}
                        className={`py-4 px-1 border-b-2 font-medium text-sm ${
                          activeTab === 'warehouse-info'
                            ? 'border-green-500 text-green-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        معلومات المستودع
                      </button>
                      <button
                        onClick={() => setActiveTab('orders')}
                        className={`py-4 px-1 border-b-2 font-medium text-sm ${
                          activeTab === 'orders'
                            ? 'border-green-500 text-green-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        الطلبات ({warehouseOrders.length})
                      </button>
                      <button
                        onClick={() => setActiveTab('inventory')}
                        className={`py-4 px-1 border-b-2 font-medium text-sm ${
                          activeTab === 'inventory'
                            ? 'border-green-500 text-green-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        المخزون
                      </button>
                    </nav>
                  </div>

                  {activeTab === 'warehouse-info' && (
                    <div className="p-6">
                      <p className="text-gray-600">معلومات المستودع الأساسية</p>
                    </div>
                  )}

                  {activeTab === 'orders' && (
                    <div className="p-6">
                      <div className="mb-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">طلبات المستودع</h3>
                        <p className="text-sm text-gray-600">إدارة الطلبات المخصصة لهذا المستودع</p>
                      </div>

                      {ordersLoading ? (
                        <div className="flex justify-center items-center py-16">
                          <Loader2 className="w-6 h-6 animate-spin text-green-600" />
                        </div>
                      ) : warehouseOrders.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                          <Package className="w-12 h-12 text-gray-400 mb-3" />
                          <p className="font-medium">لا توجد طلبات مخصصة لهذا المستودع</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {warehouseOrders.map((order) => {
                            const prepTime = order.preparing_started_at && order.ready_at
                              ? getTimeDifference(order.preparing_started_at, order.ready_at)
                              : order.preparing_started_at
                              ? getTimeDifference(order.preparing_started_at, new Date())
                              : null;

                            return (
                              <div key={order.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                                <div className="flex items-start justify-between mb-3">
                                  <div>
                                    <div className="flex items-center gap-3 mb-2">
                                      <span className="font-semibold text-gray-900">{order.order_number}</span>
                                      <OrderStatusBadge status={order.status} />
                                    </div>
                                    <div className="text-sm text-gray-600">
                                      {order.pharmacies?.name_ar || order.pharmacies?.name_en || '—'}
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1">
                                      تاريخ الإنشاء: {formatDate(order.created_at)}
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="font-semibold text-gray-900">
                                      ${order.total_amount?.toFixed(2) || '0.00'}
                                    </div>
                                  </div>
                                </div>

                                {order.status === 'preparing' && prepTime && (
                                  <div className="mb-3 p-3 bg-blue-50 rounded-lg flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-blue-600" />
                                    <span className="text-sm text-blue-700">
                                      وقت التحضير: {formatDuration(prepTime)}
                                    </span>
                                  </div>
                                )}

                                <div className="flex items-center gap-2 flex-wrap">
                                  {order.status === 'approved' && (
                                    <Button
                                      size="sm"
                                      onClick={() => handleStartPreparation(order.id)}
                                      className="gap-2"
                                    >
                                      <Play className="w-4 h-4" />
                                      بدء التحضير
                                    </Button>
                                  )}
                                  {order.status === 'preparing' && (
                                    <Button
                                      size="sm"
                                      variant="default"
                                      onClick={() => handleFinishPreparation(order.id)}
                                      className="gap-2 bg-green-600 hover:bg-green-700"
                                    >
                                      <CheckCircle className="w-4 h-4" />
                                      إنهاء التحضير
                                    </Button>
                                  )}
                                  {order.status === 'ready_for_delivery' && (
                                    <div className="flex items-center gap-2">
                                      <select
                                        value={selectedDriver}
                                        onChange={(e) => setSelectedDriver(e.target.value)}
                                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                      >
                                        <option value="">اختر سائق</option>
                                        {drivers.map((driver) => (
                                          <option key={driver.id} value={driver.id}>
                                            {driver.name}
                                          </option>
                                        ))}
                                      </select>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleAssignDriver(order.id)}
                                        className="gap-2"
                                        disabled={!selectedDriver}
                                      >
                                        <Truck className="w-4 h-4" />
                                        تعيين سائق
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'inventory' && (
                    <div className="p-6">
                      <div className="p-6 border-b border-gray-100 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">الأصناف المتاحة</h3>
                          <p className="text-sm text-gray-500">
                            يعرض قائمة بالأدوية المسجلة. سيتم ربط المخزون بالمستودع مستقبلاً.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Search className="w-4 h-4 text-gray-400" />
                          <Input
                            value={productSearch}
                            onChange={(event) => setProductSearch(event.target.value)}
                            placeholder="ابحث عن دواء..."
                            className="w-48"
                          />
                        </div>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-gray-200">
                              <th className="text-left py-3 px-6 font-medium text-gray-600">الإسم</th>
                              <th className="text-left py-3 px-6 font-medium text-gray-600">الرمز</th>
                              <th className="text-left py-3 px-6 font-medium text-gray-600">الفئة</th>
                              <th className="text-left py-3 px-6 font-medium text-gray-600">السعر</th>
                              <th className="text-left py-3 px-6 font-medium text-gray-600">الحالة</th>
                            </tr>
                          </thead>
                          <tbody>
                            {productsLoading ? (
                              <tr>
                                <td colSpan={5} className="py-6 text-center text-sm text-gray-500">
                                  جاري تحميل الأصناف...
                                </td>
                              </tr>
                            ) : filteredProducts.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="py-6 text-center text-sm text-gray-500">
                                  لا توجد أصناف مطابقة لبحثك الحالي.
                                </td>
                              </tr>
                            ) : (
                              filteredProducts.map((product) => (
                                <tr key={product.id} className="border-b border-gray-100 hover:bg-gray-50">
                                  <td className="py-4 px-6">
                                    <div className="font-medium text-gray-900">{product.name_ar || product.name_en}</div>
                                    <div className="text-xs text-gray-500">{product.name_en}</div>
                                  </td>
                                  <td className="py-4 px-6 text-sm text-gray-600">{product.sku}</td>
                                  <td className="py-4 px-6 text-sm text-gray-600">
                                    {product.product_categories?.name_ar || product.product_categories?.name_en || 'غير مصنف'}
                                  </td>
                                  <td className="py-4 px-6 font-medium text-gray-900">
                                    ${Number(product.unit_price).toFixed(2)}
                                  </td>
                                  <td className="py-4 px-6">
                                    <span
                                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                        product.is_active
                                          ? 'bg-green-100 text-green-700'
                                          : 'bg-gray-100 text-gray-600'
                                      }`}
                                    >
                                      {product.is_active ? 'متاح' : 'موقوف'}
                                    </span>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
                <Building2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">اختر مستودعاً</h3>
                <p className="text-gray-600">
                  قم باختيار أحد المستودعات من القائمة الجانبية لعرض التفاصيل وإدارتها.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <Dialog open={isWarehouseModalOpen} onOpenChange={setIsWarehouseModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{warehouseForm.id ? 'تعديل المستودع' : 'إضافة مستودع جديد'}</DialogTitle>
            <DialogDescription>أدخل بيانات المستودع الأساسية والموقع والمسؤولية.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitWarehouse} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="name_ar">الإسم (عربي)</Label>
                <Input
                  id="name_ar"
                  value={warehouseForm.name_ar}
                  onChange={(event) => handleWarehouseFormChange('name_ar', event.target.value)}
                  placeholder="المستودع المركزي"
                  required
                />
              </div>
              <div>
                <Label htmlFor="name_en">الإسم (إنجليزي)</Label>
                <Input
                  id="name_en"
                  value={warehouseForm.name_en}
                  onChange={(event) => handleWarehouseFormChange('name_en', event.target.value)}
                  placeholder="Central Warehouse"
                  required
                />
              </div>
              <div>
                <Label htmlFor="code">الكود</Label>
                <Input
                  id="code"
                  value={warehouseForm.code}
                  onChange={(event) => handleWarehouseFormChange('code', event.target.value)}
                  placeholder="WH-001"
                  required
                />
              </div>
              <div>
                <Label htmlFor="manager">مدير المستودع</Label>
                <select
                  id="manager"
                  value={warehouseForm.manager_id}
                  onChange={(event) => handleWarehouseFormChange('manager_id', event.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-200"
                >
                  <option value="">اختر مديراً</option>
                  {managers.map((manager) => (
                    <option key={manager.id} value={manager.id}>
                      {manager.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="governorate">المحافظة</Label>
                <select
                  id="governorate"
                  value={warehouseForm.governorate_id}
                  onChange={(event) => handleWarehouseFormChange('governorate_id', event.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-200"
                >
                  <option value="">اختر محافظة</option>
                  {governorates.map((governorate) => (
                    <option key={governorate.id} value={governorate.id}>
                      {governorate.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="region">المنطقة</Label>
                <select
                  id="region"
                  value={warehouseForm.region_id}
                  onChange={(event) => handleWarehouseFormChange('region_id', event.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-200"
                  disabled={!warehouseForm.governorate_id}
                >
                  <option value="">اختر منطقة</option>
                  {filteredRegions.map((region) => (
                    <option key={region.id} value={region.id}>
                      {region.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="capacity">نسبة الإشغال %</Label>
                <Input
                  id="capacity"
                  type="number"
                  min={0}
                  max={100}
                  value={warehouseForm.capacity}
                  onChange={(event) => handleWarehouseFormChange('capacity', event.target.value)}
                  placeholder="مثال: 75"
                />
              </div>
              <div>
                <Label htmlFor="phone">رقم الهاتف</Label>
                <Input
                  id="phone"
                  value={warehouseForm.phone}
                  onChange={(event) => handleWarehouseFormChange('phone', event.target.value)}
                  placeholder="+963 9 9999 999"
                />
              </div>
              <div>
                <Label htmlFor="email">البريد الإلكتروني</Label>
                <Input
                  id="email"
                  type="email"
                  value={warehouseForm.email}
                  onChange={(event) => handleWarehouseFormChange('email', event.target.value)}
                  placeholder="warehouse@example.com"
                />
              </div>
              <div>
                <Label htmlFor="latitude">خط العرض</Label>
                <Input
                  id="latitude"
                  type="number"
                  step="0.000001"
                  value={warehouseForm.latitude}
                  onChange={(event) => handleWarehouseFormChange('latitude', event.target.value)}
                  placeholder="30.0444"
                />
              </div>
              <div>
                <Label htmlFor="longitude">خط الطول</Label>
                <Input
                  id="longitude"
                  type="number"
                  step="0.000001"
                  value={warehouseForm.longitude}
                  onChange={(event) => handleWarehouseFormChange('longitude', event.target.value)}
                  placeholder="31.2357"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="address">العنوان التفصيلي</Label>
              <Textarea
                id="address"
                value={warehouseForm.address}
                onChange={(event) => handleWarehouseFormChange('address', event.target.value)}
                placeholder="اكتب العنوان التفصيلي للمستودع..."
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsWarehouseModalOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" disabled={savingWarehouse}>
                {savingWarehouse ? 'جاري الحفظ...' : warehouseForm.id ? 'حفظ التعديلات' : 'إضافة المستودع'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Warehouses;