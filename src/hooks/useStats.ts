import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Stats {
  totalOrders: number;
  activeWarehouses: number;
  registeredPharmacies: number;
  pendingDeliveries: number;
  totalRevenue: number;
  monthlyOrders: number;
}

export const useStats = () => {
  const { user, userRole } = useAuth();
  const [stats, setStats] = useState<Stats>({
    totalOrders: 0,
    activeWarehouses: 0,
    registeredPharmacies: 0,
    pendingDeliveries: 0,
    totalRevenue: 0,
    monthlyOrders: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchStats = async () => {
      try {
        setLoading(true);

        // Fetch orders count
        let ordersQuery = supabase.from('orders').select('*', { count: 'exact', head: true });
        
        if (userRole === 'pharmacy') {
          const { data: pharmacyData } = await supabase
            .from('pharmacies')
            .select('id')
            .eq('user_id', user.id)
            .single();
          if (pharmacyData) {
            ordersQuery = ordersQuery.eq('pharmacy_id', pharmacyData.id);
          }
        } else if (userRole === 'representative') {
          ordersQuery = ordersQuery.eq('created_by', user.id);
        } else if (userRole === 'delivery') {
          ordersQuery = ordersQuery.eq('driver_id', user.id);
        }

        const { count: ordersCount } = await ordersQuery;

        // Fetch warehouses count
        const { count: warehousesCount } = await supabase
          .from('warehouses')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true);

        // Fetch pharmacies count
        const { count: pharmaciesCount } = await supabase
          .from('pharmacies')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true);

        // Fetch pending deliveries
        const { count: pendingCount } = await supabase
          .from('orders')
          .select('*', { count: 'exact', head: true })
          .in('status', ['out_for_delivery', 'ready_for_delivery']);

        // Fetch total revenue
        const { data: revenueData } = await supabase
          .from('orders')
          .select('total_amount')
          .eq('status', 'delivered');

        const totalRevenue = revenueData?.reduce((sum, order) => sum + Number(order.total_amount), 0) || 0;

        // Fetch monthly orders (this month)
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const { count: monthlyCount } = await supabase
          .from('orders')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', startOfMonth.toISOString());

        setStats({
          totalOrders: ordersCount || 0,
          activeWarehouses: warehousesCount || 0,
          registeredPharmacies: pharmaciesCount || 0,
          pendingDeliveries: pendingCount || 0,
          totalRevenue,
          monthlyOrders: monthlyCount || 0,
        });
      } catch (err) {
        console.error('Error fetching stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user, userRole]);

  return { stats, loading };
};
