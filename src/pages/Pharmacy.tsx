import React, { useEffect, useMemo, useState } from 'react';
import OrderStatusBadge from '../components/OrderStatusBadge';
import { Package, Search, ShoppingCart, Plus, Minus, Eye, FileText, Loader2, Building2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { supabase } from '@/integrations/supabase/client';
import { useProducts, type Product } from '@/hooks/useProducts';
import { useOrders } from '@/hooks/useOrders';
import { useAuth } from '@/contexts/AuthContext';

type ActiveTab = 'browse' | 'orders';

type CartState = Record<string, number>;

interface PharmacyOption {
  id: string;
  name_en: string | null;
  name_ar: string | null;
}

const allowedOrderCreators = new Set(['pharmacy', 'representative', 'admin', 'supervisor']);

const Pharmacy: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('browse');
  const [cart, setCart] = useState<CartState>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [pharmacyOptions, setPharmacyOptions] = useState<PharmacyOption[]>([]);
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<string | null>(null);
  const [pharmaciesLoading, setPharmaciesLoading] = useState(false);
  const [orderNotes, setOrderNotes] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const { user, userRole } = useAuth();
  const { products, loading: productsLoading } = useProducts();
  const { orders, loading: ordersLoading } = useOrders();

  const canCreateOrders = userRole ? allowedOrderCreators.has(userRole) : false;

  useEffect(() => {
    if (!user || !canCreateOrders) {
      setPharmacyOptions([]);
      setSelectedPharmacyId(null);
      return;
    }

    const fetchPharmacies = async () => {
      try {
        setPharmaciesLoading(true);

        if (userRole === 'pharmacy') {
          const { data, error } = await supabase
            .from('pharmacies')
            .select('id, name_en, name_ar')
            .eq('user_id', user.id)
            .maybeSingle();

          if (error) throw error;

          if (!data) {
            toast.error('لم يتم العثور على بيانات الصيدلية الخاصة بك. يرجى التواصل مع المشرف.');
            setPharmacyOptions([]);
            setSelectedPharmacyId(null);
            return;
          }

          setPharmacyOptions([data]);
          setSelectedPharmacyId(data.id);
        } else {
          const { data, error } = await supabase
            .from('pharmacies')
            .select('id, name_en, name_ar')
            .order('name_en', { ascending: true });

          if (error) throw error;

          setPharmacyOptions(data || []);
          if (data && data.length > 0) {
            setSelectedPharmacyId((current) => current || data[0].id);
          }
        }
      } catch (error) {
        console.error('Error fetching pharmacies:', error);
        toast.error('تعذر تحميل الصيدليات. حاول مجدداً.');
      } finally {
        setPharmaciesLoading(false);
      }
    };

    fetchPharmacies();
  }, [user, userRole, canCreateOrders]);

  const filteredProducts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) return products;

    return products.filter((product) => {
      const matchesName =
        product.name_en.toLowerCase().includes(term) ||
        product.name_ar.toLowerCase().includes(term);

      const matchesSku = product.sku.toLowerCase().includes(term);
      const matchesManufacturer = product.manufacturer?.toLowerCase().includes(term);
      const matchesCategory = product.product_categories?.name_en
        ?.toLowerCase()
        .includes(term) || product.product_categories?.name_ar?.toLowerCase().includes(term);

      return matchesName || matchesSku || matchesManufacturer || matchesCategory;
    });
  }, [products, searchTerm]);

  const productsById = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((product) => map.set(product.id, product));
    return map;
  }, [products]);

  const cartItemCount = useMemo(
    () => Object.values(cart).reduce((total, quantity) => total + quantity, 0),
    [cart]
  );

  const cartTotal = useMemo(
    () =>
      Object.entries(cart).reduce((total, [productId, quantity]) => {
        const product = productsById.get(productId);
        return total + (product ? Number(product.unit_price) * quantity : 0);
      }, 0),
    [cart, productsById]
  );

  const addToCart = (productId: string) => {
    setCart((prev) => ({
      ...prev,
      [productId]: (prev[productId] || 0) + 1,
    }));
    toast.success('تمت إضافة المنتج إلى السلة');
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => {
      const next = { ...prev };
      if (!next[productId]) return next;

      if (next[productId] > 1) {
        next[productId] -= 1;
      } else {
        delete next[productId];
      }
      return next;
    });
    toast.info('تم تحديث السلة');
  };

  const resetCart = () => {
    setCart({});
    setOrderNotes('');
  };

  const handleSubmitOrder = async () => {
    if (!user) {
      toast.error('يرجى تسجيل الدخول لإتمام الطلب');
      return;
    }

    if (!canCreateOrders) {
      toast.error('ليس لديك صلاحية إنشاء طلبات');
      return;
    }

    if (!selectedPharmacyId) {
      toast.error('يرجى اختيار الصيدلية قبل إتمام الطلب');
      return;
    }

    if (cartItemCount === 0) {
      toast.error('السلة فارغة. يرجى إضافة منتجات قبل الإرسال.');
      return;
    }

    const itemsPayload = Object.entries(cart).map(([productId, quantity]) => ({
      product_id: productId,
      quantity,
    }));

    try {
      setSubmittingOrder(true);
      const { data, error } = await supabase.rpc('create_order_with_items', {
        p_pharmacy_id: selectedPharmacyId,
        p_created_by: user.id,
        p_items: itemsPayload,
        p_notes: orderNotes || null,
      });

      if (error) throw error;

      const createdOrder = data?.[0];
      toast.success(
        createdOrder
          ? `تم إرسال الطلب بنجاح (#${createdOrder.order_number})`
          : 'تم إرسال الطلب بنجاح'
      );

      resetCart();
      setActiveTab('orders');
    } catch (error: unknown) {
      console.error('Error submitting order:', error);
      const message = error instanceof Error ? error.message : 'تعذر إنشاء الطلب. حاول مرة أخرى.';
      toast.error(message);
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleViewOrder = (orderNumber: string) => {
    toast.info(`فتح تفاصيل الطلب ${orderNumber}`);
  };

  const handleViewInvoice = (orderNumber: string) => {
    toast.info(`تحميل فاتورة الطلب ${orderNumber}`);
  };

  const renderCartSummary = () => {
    if (cartItemCount === 0) return null;

    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-2">
          <ShoppingCart className="w-5 h-5 text-green-600" />
          <span className="font-medium text-green-700">
            {cartItemCount} منتج - {cartTotal.toFixed(2)} $
          </span>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <textarea
            value={orderNotes}
            onChange={(event) => setOrderNotes(event.target.value)}
            rows={2}
            placeholder="ملاحظات خاصة للطلب (اختياري)"
            className="w-full sm:w-64 rounded-lg border border-green-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <button
            onClick={handleSubmitOrder}
            disabled={submittingOrder}
            className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {submittingOrder && <Loader2 className="w-4 h-4 animate-spin" />}
            إرسال الطلب
          </button>
        </div>
      </div>
    );
  };

  const renderPharmacySelector = () => {
    if (!canCreateOrders) {
      return (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-center gap-3 mb-6">
          <Package className="w-6 h-6 text-yellow-600" />
          <div>
            <h3 className="font-semibold text-yellow-800">وصول محدود</h3>
            <p className="text-sm text-yellow-700">
              يمكنك تصفح الطلبات، لكن لا تمتلك صلاحية إنشاء طلبات جديدة.
            </p>
          </div>
        </div>
      );
    }

    if (pharmaciesLoading) {
      return (
        <div className="bg-white border border-gray-200 rounded-lg p-4 flex items-center gap-3 mb-6">
          <Loader2 className="w-5 h-5 animate-spin text-green-600" />
          <span className="text-sm text-gray-600">جاري تحميل الصيدليات المربوطة بحسابك...</span>
        </div>
      );
    }

    if (pharmacyOptions.length === 0) {
      return (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3 mb-6">
          <Package className="w-6 h-6 text-red-600" />
          <div>
            <h3 className="font-semibold text-red-800">لا توجد صيدليات مرتبطة</h3>
            <p className="text-sm text-red-700">
              لم يتم العثور على صيدليات مرتبطة بحسابك. يرجى التواصل مع المشرف للنظر في صلاحياتك.
            </p>
          </div>
        </div>
      );
    }

    if (pharmacyOptions.length === 1) {
      const pharmacy = pharmacyOptions[0];
      return (
        <div className="bg-white border border-gray-200 rounded-lg p-4 flex items-center gap-3 mb-6">
          <Building2 className="w-6 h-6 text-green-600" />
          <div>
            <h3 className="font-semibold text-gray-900">الصيدلية المرتبطة</h3>
            <p className="text-sm text-gray-600">
              {pharmacy.name_ar || pharmacy.name_en || 'صيدلية غير مسماة'}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white border border-gray-200 rounded-lg p-4 mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">اختر الصيدلية</label>
        <select
          value={selectedPharmacyId ?? ''}
          onChange={(event) => setSelectedPharmacyId(event.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
        >
          <option value="" disabled>
            اختر صيدلية...
          </option>
          {pharmacyOptions.map((pharmacy) => (
            <option key={pharmacy.id} value={pharmacy.id}>
              {pharmacy.name_ar || pharmacy.name_en || 'صيدلية غير مسماة'}
            </option>
          ))}
        </select>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">بوابة الصيدليات</h1>
        <p className="text-gray-600">
          تصفح الأدوية المتاحة، أنشئ طلبات جديدة، وتابع حالة طلباتك في الوقت الفعلي.
        </p>
      </div>

      {renderPharmacySelector()}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-8">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            <button
              onClick={() => setActiveTab('browse')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'browse'
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              تصفح الأدوية
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'orders'
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              طلباتي
            </button>
          </nav>
        </div>

        {activeTab === 'browse' && (
          <div className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="relative flex-1 max-w-xl">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="ابحث عن دواء بالاسم أو الكود أو الشركة المصنعة..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
              <div className="text-sm text-gray-500 flex items-center gap-2">
                <Package className="w-4 h-4" />
                <span>{products.length} صنف متاح</span>
              </div>
            </div>

            {renderCartSummary()}

            {productsLoading ? (
              <div className="flex items-center justify-center py-24">
                <Loader2 className="w-8 h-8 animate-spin text-green-600" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-gray-500">
                <Package className="w-12 h-12 text-gray-400 mb-3" />
                <p className="font-medium">لا توجد أدوية مطابقة لبحثك</p>
                <p className="text-sm text-gray-400 mt-1">حاول تعديل كلمات البحث أو إزالة الفلتر.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((product) => {
                  const quantityInCart = cart[product.id] || 0;
                  return (
                    <div key={product.id} className="bg-gray-50 rounded-lg p-6 border border-gray-200 flex flex-col gap-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold text-gray-900 mb-1">{product.name_ar}</h3>
                          <p className="text-sm text-gray-500">{product.name_en}</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {product.product_categories && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                {product.product_categories.name_ar || product.product_categories.name_en}
                              </span>
                            )}
                            {product.requires_prescription && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                                يتطلب وصفة
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-gray-900">
                            {Number(product.unit_price).toFixed(2)} $
                          </p>
                          <p className="text-xs text-gray-500 mt-1">الوحدة: {product.unit}</p>
                          {product.manufacturer && (
                            <p className="text-xs text-gray-400 mt-1">{product.manufacturer}</p>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-gray-600 line-clamp-3">{product.description}</p>

                      <div className="flex items-center justify-between mt-auto">
                        {quantityInCart > 0 ? (
                          <div className="flex items-center space-x-3">
                            <button
                              onClick={() => removeFromCart(product.id)}
                              className="w-8 h-8 bg-red-100 text-red-600 rounded-full flex items-center justify-center hover:bg-red-200 transition-colors"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="font-medium text-gray-900">{quantityInCart}</span>
                            <button
                              onClick={() => addToCart(product.id)}
                              className="w-8 h-8 bg-green-100 text-green-600 rounded-full flex items-center justify-center hover:bg-green-200 transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => addToCart(product.id)}
                            className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors flex items-center space-x-2"
                          >
                            <Plus className="w-4 h-4" />
                            <span>أضف إلى السلة</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">سجل الطلبات</h3>
              <button className="text-green-600 hover:text-green-700 text-sm font-medium flex items-center space-x-1">
                <FileText className="w-4 h-4" />
                <span>تصدير التقرير</span>
              </button>
            </div>

            {ordersLoading ? (
              <div className="flex items-center justify-center py-24">
                <Loader2 className="w-8 h-8 animate-spin text-green-600" />
              </div>
            ) : orders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-gray-500">
                <Package className="w-12 h-12 text-gray-400 mb-3" />
                <p className="font-medium">لا توجد طلبات حتى الآن</p>
                <p className="text-sm text-gray-400 mt-1">ابدأ بتقديم طلب جديد من تبويب "تصفح الأدوية".</p>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => {
                  const itemsCount = order.order_items?.reduce((sum, item) => sum + (item.quantity || 0), 0) ?? 0;
                  const orderTotal = Number(order.total_amount || 0).toFixed(2);
                  const formattedDate = order.created_at
                    ? new Date(order.created_at).toLocaleString()
                    : '—';
                  return (
                    <div key={order.id} className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                        <div>
                          <h4 className="font-semibold text-gray-900 text-lg">{order.order_number}</h4>
                          <p className="text-sm text-gray-600">تم الإنشاء في {formattedDate}</p>
                          {order.pharmacies && (
                            <p className="text-xs text-gray-500 mt-1">
                              صيدلية: {order.pharmacies.name_ar || order.pharmacies.name_en}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <OrderStatusBadge status={order.status} />
                          <span className="text-sm text-gray-600">{itemsCount} صنف</span>
                          <span className="text-lg font-semibold text-gray-900">{orderTotal} $</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          onClick={() => handleViewOrder(order.order_number)}
                          className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center space-x-1"
                        >
                          <Eye className="w-4 h-4" />
                          <span>عرض التفاصيل</span>
                        </button>
                        {order.status === 'delivered' && (
                          <button
                            onClick={() => handleViewInvoice(order.order_number)}
                            className="text-purple-600 hover:text-purple-700 text-sm font-medium flex items-center space-x-1"
                          >
                            <FileText className="w-4 h-4" />
                            <span>تحميل الفاتورة</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Pharmacy;

