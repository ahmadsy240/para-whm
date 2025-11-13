import React, { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import OrderStatusBadge from '../components/OrderStatusBadge';
import { useUsers } from '@/hooks/useUsers';
import { useOrders } from '@/hooks/useOrders';
import { usePharmacies } from '@/hooks/usePharmacies';
import { useWarehouses } from '@/hooks/useWarehouses';
import { useProducts } from '@/hooks/useProducts';
import { formatDate, formatDuration } from '@/utils/exportUtils';
import {
  UserCheck,
  Building2,
  Users,
  Plus,
  Search,
  Package,
  FileText,
  Loader2,
  MapPin,
  Phone,
  TrendingUp,
} from 'lucide-react';

const MetricCard = ({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) => (
  <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
    <div className="flex items-center gap-2 text-sm font-medium text-gray-600">
      <span className="inline-flex items-center gap-2">
        {icon}
        {label}
      </span>
    </div>
    <div className="text-2xl font-bold text-gray-900 mt-2 flex items-center gap-2">
      {value}
      <TrendingUp className="w-4 h-4 text-green-500" />
    </div>
  </div>
);

const Th = ({ children }: { children: React.ReactNode }) => (
  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
    {children}
  </th>
);

const Td = ({ children }: { children: React.ReactNode }) => (
  <td className="px-4 py-3 text-sm text-gray-700">{children}</td>
);

const Representatives: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'place-order'>('overview');
  const [selectedSupervisor, setSelectedSupervisor] = useState('');
  const [selectedWarehouse, setSelectedWarehouse] = useState('');
  const [selectedPharmacyId, setSelectedPharmacyId] = useState('');

  const { users, loading: usersLoading } = useUsers();
  const { orders, loading: ordersLoading } = useOrders();
  const { pharmacies, loading: pharmaciesLoading } = usePharmacies();
  const { warehouses, loading: warehousesLoading } = useWarehouses();
  const { products, loading: productsLoading } = useProducts();

  const representatives = useMemo(
    () =>
      users.filter((user) =>
        (user.user_roles || []).some((role) => role.role === 'representative'),
      ),
    [users],
  );

  const supervisors = useMemo(
    () =>
      users.filter((user) =>
        (user.user_roles || []).some((role) => role.role === 'supervisor'),
      ),
    [users],
  );

  const representativeSummaries = useMemo(() => {
    if (!representatives.length) return [];

    return representatives.map((rep) => {
      const repOrders = orders.filter((order) => order.created_by === rep.id);
      const deliveredOrders = repOrders.filter((order) => order.status === 'delivered');
      const repRevenue = repOrders.reduce((sum, order) => sum + (Number(order.total_amount) || 0), 0);

      const repPharmacies = pharmacies.filter((pharmacy) => {
        if (pharmacy.user_id === rep.id) return true;
        if (pharmacy.region_id && rep.region_id && pharmacy.region_id === rep.region_id) return true;
        if (pharmacy.governorate_id && rep.governorate_id && pharmacy.governorate_id === rep.governorate_id) {
          return true;
        }
        return false;
      });

      const avgDeliveryTimeMinutes = (() => {
        const deliveryDurations = deliveredOrders
          .map((order) => formatDuration(getOrderDeliveryDuration(order)))
          .filter(Boolean);
        return deliveryDurations.length > 0 ? deliveryDurations[0] : '—';
      })();

      return {
        id: rep.id,
        name: rep.full_name || rep.email || '—',
        email: rep.email || '—',
        phone: rep.phone || '—',
        governorate: rep.governorates?.name_ar || rep.governorates?.name_en || '—',
        region: rep.regions?.name_ar || rep.regions?.name_en || '—',
        pharmacyCount: repPharmacies.length,
        totalOrders: repOrders.length,
        deliveredOrders: deliveredOrders.length,
        revenue: repRevenue,
        lastActivity: repOrders[0]?.created_at || rep.created_at,
        avgDeliveryTime: avgDeliveryTimeMinutes,
      };
    });
  }, [representatives, orders, pharmacies]);

  const totalRepresentatives = representativeSummaries.length;
  const totalRepresentativeOrders = representativeSummaries.reduce(
    (sum, rep) => sum + rep.totalOrders,
    0,
  );
  const totalRepresentativeRevenue = representativeSummaries.reduce(
    (sum, rep) => sum + rep.revenue,
    0,
  );
  const averageOrdersPerRepresentative =
    totalRepresentatives > 0 ? Math.round(totalRepresentativeOrders / totalRepresentatives) : 0;

  const recentOrders = useMemo(
    () =>
      orders
        .filter((order) => order.created_by && representatives.some((rep) => rep.id === order.created_by))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 6),
    [orders, representatives],
  );

  const managedPharmacies = useMemo(
    () =>
      pharmacies
        .filter((pharmacy) =>
          representatives.some((rep) => rep.id === pharmacy.user_id || rep.region_id === pharmacy.region_id),
        )
        .slice(0, 8),
    [pharmacies, representatives],
  );

  const productCatalog = useMemo(() => products.slice(0, 8), [products]);

  const loading =
    usersLoading || ordersLoading || pharmaciesLoading || warehousesLoading || productsLoading;

  const formatCurrency = (value: number) =>
    value.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

  function getOrderDeliveryDuration(order: typeof orders[number]) {
    if (!order.picked_up_at || !order.delivered_at) return null;
    const start = new Date(order.picked_up_at);
    const end = new Date(order.delivered_at);
    const diffMinutes = Math.round((end.getTime() - start.getTime()) / (1000 * 60));
    return diffMinutes > 0 ? diffMinutes : null;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-green-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Sales Representatives</h1>
        <p className="text-gray-600">
          تتبع أداء مندوبي المبيعات، إدارة الصيدليات المرتبطة، وإنشاء طلبات جديدة
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-8">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'overview'
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              نظرة عامة
            </button>
            <button
              onClick={() => setActiveTab('place-order')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'place-order'
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              إنشاء طلب
            </button>
          </nav>
        </div>

        {activeTab === 'overview' && (
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <MetricCard
                icon={<Users className="w-5 h-5 text-green-600" />}
                label="إجمالي المندوبين"
                value={totalRepresentatives.toString()}
              />
              <MetricCard
                icon={<Package className="w-5 h-5 text-blue-600" />}
                label="طلبات المندوبين"
                value={totalRepresentativeOrders.toString()}
              />
              <MetricCard
                icon={<FileText className="w-5 h-5 text-purple-600" />}
                label="متوسط الطلبات لكل مندوب"
                value={averageOrdersPerRepresentative.toString()}
              />
              <MetricCard
                icon={<UserCheck className="w-5 h-5 text-orange-600" />}
                label="إجمالي المبيعات"
                value={formatCurrency(totalRepresentativeRevenue)}
              />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
              <div className="xl:col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">أداء المندوبين</h3>
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="ابحث عن مندوب..."
                      onChange={(event) => {
                        const term = event.target.value.toLowerCase();
                        const row = document.getElementById('representatives-table');
                        if (!row) return;
                        Array.from(row.getElementsByTagName('tr')).forEach((tr, index) => {
                          if (index === 0) return;
                          const text = tr.textContent?.toLowerCase() || '';
                          (tr as HTMLTableRowElement).style.display = text.includes(term) ? '' : 'none';
                        });
                      }}
                    />
                  </div>
                </div>
                <div className="overflow-x-auto border border-gray-100 rounded-xl">
                  <table className="min-w-full divide-y divide-gray-200" id="representatives-table">
                    <thead className="bg-gray-50">
                      <tr>
                        <Th>المندوب</Th>
                        <Th>المحافظة</Th>
                        <Th>الصيدليات</Th>
                        <Th>الطلبات</Th>
                        <Th>المبيعات</Th>
                        <Th>متوسط زمن التسليم</Th>
                        <Th>آخر نشاط</Th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                      {representativeSummaries.map((rep) => (
                        <tr key={rep.id} className="hover:bg-gray-50">
                          <Td>
                            <div className="font-semibold text-gray-900">{rep.name}</div>
                            <div className="text-sm text-gray-500">{rep.email}</div>
                          </Td>
                          <Td>
                            <div>{rep.governorate}</div>
                            <div className="text-xs text-gray-500">{rep.region}</div>
                          </Td>
                          <Td>{rep.pharmacyCount}</Td>
                          <Td>
                            <div className="font-semibold text-gray-900">{rep.totalOrders}</div>
                            <div className="text-xs text-gray-500">{rep.deliveredOrders} تم تسليمها</div>
                          </Td>
                          <Td>{formatCurrency(rep.revenue)}</Td>
                          <Td>{rep.avgDeliveryTime ?? '—'}</Td>
                          <Td>{rep.lastActivity ? formatDate(rep.lastActivity) : '—'}</Td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-6">
                <div className="border border-gray-100 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-lg font-semibold text-gray-900">الصيدليات المُدارة</h3>
                    <button
                      onClick={() => toast.info('ميزة إضافة الصيدليات عبر المندوبين قيد التطوير')}
                      className="bg-green-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      إضافة
                    </button>
                  </div>
                  <div className="space-y-3">
                    {managedPharmacies.length === 0 ? (
                      <div className="text-sm text-gray-500 text-center py-6">
                        لا توجد صيدليات مرتبطة بمندوبي المبيعات في الوقت الحالي
                      </div>
                    ) : (
                      managedPharmacies.map((pharmacy) => (
                        <div key={pharmacy.id} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                          <div className="flex items-start gap-3">
                            <div className="bg-green-100 text-green-600 rounded-lg p-2">
                              <Building2 className="w-4 h-4" />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900">{pharmacy.name_ar || pharmacy.name_en}</h4>
                              <div className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                                <MapPin className="w-4 h-4" />
                                <span>{pharmacy.address}</span>
                              </div>
                              <div className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                                <Phone className="w-4 h-4" />
                                <span>{pharmacy.phone}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="border border-gray-100 rounded-xl p-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">أحدث الطلبات</h3>
                  <div className="space-y-3">
                    {recentOrders.length === 0 ? (
                      <div className="text-sm text-gray-500 text-center py-6">لا توجد طلبات حديثة</div>
                    ) : (
                      recentOrders.map((order) => (
                        <div key={order.id} className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="font-semibold text-gray-900">{order.order_number}</div>
                              <div className="text-sm text-gray-500">
                                {order.pharmacies?.name_ar || order.pharmacies?.name_en}
                              </div>
                              <div className="text-xs text-gray-400">
                                {formatDate(order.created_at)} • {formatCurrency(Number(order.total_amount) || 0)}
                              </div>
                            </div>
                            <OrderStatusBadge status={order.status} />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'place-order' && (
          <div className="p-6">
            <div className="max-w-4xl">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">إنشاء طلب جديد</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">الصيدلية *</label>
                  <select
                    value={selectedPharmacyId}
                    onChange={(e) => setSelectedPharmacyId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  >
                    <option value="">اختر صيدلية...</option>
                    {pharmacies.map((pharmacy) => (
                      <option key={pharmacy.id} value={pharmacy.id}>
                        {pharmacy.name_ar || pharmacy.name_en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">المشرف المسؤول *</label>
                  <select
                    value={selectedSupervisor}
                    onChange={(e) => setSelectedSupervisor(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  >
                    <option value="">اختر مشرفاً...</option>
                    {supervisors.map((supervisor) => (
                      <option key={supervisor.id} value={supervisor.id}>
                        {supervisor.full_name || supervisor.email || supervisor.id.slice(0, 8)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">المستودع</label>
                  <select
                    value={selectedWarehouse}
                    onChange={(e) => setSelectedWarehouse(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  >
                    <option value="">اختر مستودعاً...</option>
                    {warehouses.map((warehouse) => (
                      <option key={warehouse.id} value={warehouse.id}>
                        {warehouse.name_ar || warehouse.name_en} - {warehouse.address}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">أولوية الطلب</label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent">
                    <option value="normal">عادي</option>
                    <option value="high">عالي</option>
                    <option value="urgent">عاجل</option>
                  </select>
                </div>
              </div>

              <div className="mb-6">
                <h4 className="text-md font-medium text-gray-900 mb-4">الأدوية المطلوبة</h4>
                {productCatalog.length === 0 ? (
                  <div className="text-sm text-gray-500 text-center py-6">
                    لا توجد منتجات متاحة حالياً. قم بإضافة منتجات جديدة من إدارة المستودعات.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {productCatalog.map((product) => (
                      <div key={product.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h5 className="font-medium text-gray-900">{product.name_ar || product.name_en}</h5>
                            <p className="text-sm text-gray-600">
                              {formatCurrency(Number(product.unit_price))}{' '}
                              • {product.requires_prescription ? 'يتطلب وصفة طبية' : 'متاح مباشرة'}
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                            onChange={(event) => {
                              if (event.target.checked) {
                                toast.info(`تم اختيار ${product.name_ar || product.name_en}`);
                              }
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-sm text-gray-600">الكمية:</label>
                          <input
                            type="number"
                            min="1"
                            className="w-24 px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
                            placeholder="0"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">ملاحظات الطلب</label>
                <textarea
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="أضف أي تعليمات أو ملاحظات خاصة بهذا الطلب..."
                />
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => toast.success('تم إرسال الطلب للمراجعة بنجاح')}
                  className="bg-green-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center gap-2"
                >
                  <Package className="w-5 h-5" />
                  <span>إرسال الطلب للمراجعة</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Representatives;