import React, { useEffect, useMemo, useState } from 'react';
import OrderStatusBadge from '../components/OrderStatusBadge';
import {
  Truck,
  MapPin,
  Phone,
  Package,
  CheckCircle,
  Clock,
  Navigation,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useOrders } from '@/hooks/useOrders';
import { useAuth } from '@/contexts/AuthContext';
import { useActivityLog } from '@/hooks/useActivityLog';
import type { OrderStatus } from '@/utils/orderStatus';

const ACTIVE_STATUSES: OrderStatus[] = ['ready_for_delivery', 'out_for_delivery'];
const COMPLETED_STATUS: OrderStatus = 'delivered';

const priorityColors: Record<'high' | 'medium' | 'low', string> = {
  high: 'text-red-600 bg-red-100',
  medium: 'text-yellow-600 bg-yellow-100',
  low: 'text-green-600 bg-green-100',
};

const formatDateTime = (value?: string | null) => {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: 'short',
  });
};

const getPriority = (
  status: OrderStatus,
  totalAmount: number | null | undefined,
): 'high' | 'medium' | 'low' => {
  if (status === 'out_for_delivery') return 'high';
  if (status === 'ready_for_delivery') return totalAmount && totalAmount > 500 ? 'high' : 'medium';
  return 'low';
};

const Delivery: React.FC = () => {
  const { orders, loading: ordersLoading, updateOrderStatus, error: ordersError } = useOrders();
  const { userRole } = useAuth();
  const { logActivity } = useActivityLog();
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const activeOrders = useMemo(
    () => orders.filter((order) => ACTIVE_STATUSES.includes(order.status)),
    [orders],
  );

  const completedOrders = useMemo(
    () => orders.filter((order) => order.status === COMPLETED_STATUS),
    [orders],
  );

  useEffect(() => {
    if (!selectedOrderId && activeOrders.length > 0) {
      setSelectedOrderId(activeOrders[0].id);
    } else if (selectedOrderId && !orders.some((order) => order.id === selectedOrderId)) {
      setSelectedOrderId(activeOrders[0]?.id ?? null);
    }
  }, [activeOrders, orders, selectedOrderId]);

  const selectedOrder = useMemo(
    () => orders.find((order) => order.id === selectedOrderId) ?? null,
    [orders, selectedOrderId],
  );

  const getPriorityColor = (order: typeof orders[number]) =>
    priorityColors[getPriority(order.status, order.total_amount)];

  const handleStartDelivery = async (orderId: string) => {
    const order = orders.find((item) => item.id === orderId);
    setUpdatingOrderId(orderId);
    const success = await updateOrderStatus(orderId, 'out_for_delivery');
    setUpdatingOrderId(null);

    if (success) {
      toast.success('تم بدء عملية التوصيل');
      if (order) {
        void logActivity({
          activityType: 'order_status_changed',
          entityType: 'order',
          entityId: orderId,
          description: `تم تحديث حالة الطلب ${order.order_number} من ${order.status} إلى out_for_delivery`,
          metadata: {
            order_number: order.order_number,
            old_status: order.status,
            new_status: 'out_for_delivery',
          },
        });
      }
    } else {
      toast.error('تعذر تحديث حالة الطلب. حاول مرة أخرى.');
    }
  };

  const handleMarkDelivered = async (orderId: string) => {
    const order = orders.find((item) => item.id === orderId);
    setUpdatingOrderId(orderId);
    const success = await updateOrderStatus(orderId, 'delivered');
    setUpdatingOrderId(null);

    if (success) {
      toast.success('تم إكمال التوصيل بنجاح');
      if (order) {
        void logActivity({
          activityType: 'order_status_changed',
          entityType: 'order',
          entityId: orderId,
          description: `تم تحديث حالة الطلب ${order.order_number} من ${order.status} إلى delivered`,
          metadata: {
            order_number: order.order_number,
            old_status: order.status,
            new_status: 'delivered',
          },
        });
      }
    } else {
      toast.error('تعذر تحديث حالة الطلب. حاول مرة أخرى.');
    }
  };

  const handleGetDirections = (orderNumber: string) => {
    toast.info(`جارٍ فتح اتجاهات الطلب ${orderNumber}`);
  };

  const renderOrderSummary = () => {
    if (ordersLoading) {
      return (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-green-600" />
        </div>
      );
    }

    if (ordersError) {
      return (
        <div className="flex flex-col items-center justify-center py-20 text-red-600">
          <AlertCircle className="w-10 h-10 mb-2" />
          <p className="font-medium">تعذر تحميل الطلبات</p>
          <p className="text-sm text-red-500 mt-1">{ordersError}</p>
        </div>
      );
    }

    if (activeOrders.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-20 text-gray-500">
          <Truck className="w-12 h-12 text-gray-400 mb-3" />
          <p className="font-medium">لا توجد طلبات جاهزة للتوصيل حالياً</p>
          <p className="text-sm text-gray-400 mt-1">سيتم تحديث القائمة فور توفر طلبات جديدة.</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {activeOrders.map((order) => {
          const itemsCount =
            order.order_items?.reduce((sum, item) => sum + (item.quantity || 0), 0) ?? 0;
          const priorityLabel = getPriority(order.status, order.total_amount);

          return (
            <div
              key={order.id}
              className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                selectedOrderId === order.id
                  ? 'border-blue-200 bg-blue-50'
                  : 'border-gray-200 hover:border-blue-200 hover:bg-blue-50'
              }`}
              onClick={() => setSelectedOrderId(order.id)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Truck className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {order.pharmacies?.name_ar || order.pharmacies?.name_en || 'صيدلية غير معروفة'}
                    </h3>
                    <p className="text-sm text-gray-600">{order.order_number}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPriorityColor(
                      order,
                    )}`}
                  >
                    {priorityLabel.toUpperCase()}
                  </span>
                  <OrderStatusBadge status={order.status} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="flex items-center space-x-2 text-gray-600">
                  <Package className="w-4 h-4" />
                  <span>{itemsCount} أصناف</span>
                </div>
                <div className="flex items-center space-x-2 text-gray-600">
                  <Clock className="w-4 h-4" />
                  <span>
                    جاهز منذ: {formatDateTime(order.ready_at ?? order.updated_at ?? order.created_at)}
                  </span>
                </div>
                <div className="flex items-center space-x-2 text-gray-600">
                  <MapPin className="w-4 h-4" />
                  <span>{order.pharmacies?.address || 'بدون عنوان'}</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {order.status === 'ready_for_delivery' && (
                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      handleStartDelivery(order.id);
                    }}
                    disabled={updatingOrderId === order.id}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center space-x-2 disabled:opacity-70"
                  >
                    {updatingOrderId === order.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Navigation className="w-4 h-4" />
                    )}
                    <span>بدء التوصيل</span>
                  </button>
                )}
                {order.status === 'out_for_delivery' && (
                  <>
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        handleMarkDelivered(order.id);
                      }}
                      disabled={updatingOrderId === order.id}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors flex items-center space-x-2 disabled:opacity-70"
                    >
                      {updatingOrderId === order.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle className="w-4 h-4" />
                      )}
                      <span>تسجيل التسليم</span>
                    </button>
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        handleGetDirections(order.order_number);
                      }}
                      className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center space-x-2"
                    >
                      <Navigation className="w-4 h-4" />
                      <span>الاتجاهات</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">إدارة التوصيل</h1>
        <p className="text-gray-600">
          تتبع الطلبات المخصصة للمندوبين وتحديث حالة التوصيل لحظة بلحظة.
        </p>
      </div>

      {userRole !== 'delivery' && (
        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
          يمكنك عرض حالة التوصيل لجميع الطلبات. يتم عرض الطلبات الجاهزة أو الجارية أولاً، يليها
          سجل الطلبات المكتملة.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">الطلبات النشطة</h2>
            </div>
            <div className="p-6">{renderOrderSummary()}</div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 mt-6">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">الطلبات المكتملة</h2>
            </div>
            <div className="p-6">
              {completedOrders.length === 0 ? (
                <div className="text-sm text-gray-500">لم يتم تسجيل أي طلب تم تسليمه اليوم.</div>
              ) : (
                <div className="space-y-3">
                  {completedOrders.map((order) => {
                    const itemsCount =
                      order.order_items?.reduce((sum, item) => sum + (item.quantity || 0), 0) ?? 0;
                    return (
                      <div
                        key={order.id}
                        className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                            <CheckCircle className="w-4 h-4 text-green-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">
                              {order.pharmacies?.name_ar || order.pharmacies?.name_en || 'صيدلية'}
                            </h4>
                            <p className="text-sm text-gray-600">
                              {order.order_number} • {itemsCount} صنف
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-green-700">تم التسليم</p>
                          <p className="text-sm text-gray-600">{formatDateTime(order.delivered_at)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          {selectedOrder ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">تفاصيل الطلب</h3>
                <div className="flex items-center space-x-2 mb-4">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPriorityColor(
                      selectedOrder,
                    )}`}
                  >
                    {getPriority(selectedOrder.status, selectedOrder.total_amount).toUpperCase()} PRIORITY
                  </span>
                  <OrderStatusBadge status={selectedOrder.status} />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">معلومات الصيدلية</h4>
                  <div className="space-y-2 text-sm">
                    <p className="font-medium">
                      {selectedOrder.pharmacies?.name_ar ||
                        selectedOrder.pharmacies?.name_en ||
                        'صيدلية غير معروفة'}
                    </p>
                    <div className="flex items-start space-x-2 text-gray-600">
                      <MapPin className="w-4 h-4 mt-0.5" />
                      <span>{selectedOrder.pharmacies?.address || 'لا يوجد عنوان محفوظ'}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-gray-600">
                      <Phone className="w-4 h-4" />
                      <span>{selectedOrder.pharmacies?.phone || 'لا يوجد رقم هاتف'}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-2">معلومات الطلب</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">رقم الطلب:</span>
                      <span className="font-medium">{selectedOrder.order_number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">قيمة الطلب:</span>
                      <span className="font-medium">
                        {selectedOrder.total_amount
                          ? `${Number(selectedOrder.total_amount).toFixed(2)} $`
                          : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">تاريخ الإنشاء:</span>
                      <span className="font-medium">{formatDateTime(selectedOrder.created_at)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">وقت الإستلام:</span>
                      <span className="font-medium">{formatDateTime(selectedOrder.picked_up_at)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">رقم المستودع:</span>
                      <span className="font-medium">
                        {selectedOrder.warehouse_id ? `#${selectedOrder.warehouse_id.slice(0, 8)}…` : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {selectedOrder.notes && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">ملاحظات إضافية</h4>
                    <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{selectedOrder.notes}</p>
                  </div>
                )}

                <div className="pt-4 border-t border-gray-200 space-y-2">
                  {selectedOrder.status === 'ready_for_delivery' && (
                    <button
                      onClick={() => handleStartDelivery(selectedOrder.id)}
                      disabled={updatingOrderId === selectedOrder.id}
                      className="w-full bg-blue-600 text-white px-4 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2 disabled:opacity-70"
                    >
                      {updatingOrderId === selectedOrder.id ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Navigation className="w-5 h-5" />
                      )}
                      <span>بدء التوصيل</span>
                    </button>
                  )}
                  {selectedOrder.status === 'out_for_delivery' && (
                    <>
                      <button
                        onClick={() => handleMarkDelivered(selectedOrder.id)}
                        disabled={updatingOrderId === selectedOrder.id}
                        className="w-full bg-green-600 text-white px-4 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center justify-center space-x-2 disabled:opacity-70"
                      >
                        {updatingOrderId === selectedOrder.id ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <CheckCircle className="w-5 h-5" />
                        )}
                        <span>تسجيل التسليم</span>
                      </button>
                      <button
                        onClick={() => handleGetDirections(selectedOrder.order_number)}
                        className="w-full border border-gray-300 text-gray-700 px-4 py-3 rounded-lg font-medium hover:bg-gray-50 transition-colors flex items-center justify-center space-x-2"
                      >
                        <Navigation className="w-5 h-5" />
                        <span>الاتجاهات</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <Truck className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">اختر طلباً للتفاصيل</h3>
              <p className="text-gray-600">
                اختر طلباً من قائمة الطلبات النشطة لعرض التفاصيل وتحديث الحالة.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Delivery;

