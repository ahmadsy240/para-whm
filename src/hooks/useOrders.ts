import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Database } from '@/integrations/supabase/types';

type OrderStatus = Database['public']['Enums']['order_status'];

export interface Order {
  id: string;
  order_number: string;
  pharmacy_id: string;
  created_by?: string;
  status: OrderStatus;
  total_amount: number | null;
  created_at: string;
  updated_at?: string | null;
  submitted_at?: string;
  preparing_started_at?: string | null;
  ready_at?: string | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
  notes?: string | null;
  warehouse_id?: string | null;
  driver_id?: string | null;
  pharmacies?: {
    name_en: string;
    name_ar: string;
    phone: string;
    address: string;
  };
  order_items?: Array<{
    quantity: number;
    unit_price: number;
    subtotal: number;
  }>;
}

export const useOrders = () => {
  const { user, userRole } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const fetchOrders = async () => {
      try {
        setLoading(true);
        let query = supabase
          .from('orders')
          .select(`
            *,
            pharmacies:pharmacy_id (name_en, name_ar, phone, address),
            order_items (quantity, unit_price, subtotal)
          `)
          .order('created_at', { ascending: false });

        // Filter based on role
        if (userRole === 'pharmacy') {
          const { data: pharmacyData } = await supabase
            .from('pharmacies')
            .select('id')
            .eq('user_id', user.id)
            .single();
          
          if (pharmacyData) {
            query = query.eq('pharmacy_id', pharmacyData.id);
          }
        } else if (userRole === 'delivery') {
          query = query.eq('driver_id', user.id);
        } else if (userRole === 'representative') {
          query = query.eq('created_by', user.id);
        } else if (userRole === 'supervisor') {
          // Supervisors see orders in their governorate
          const { data: profile } = await supabase
            .from('profiles')
            .select('governorate_id')
            .eq('id', user.id)
            .single();
          
          if (profile?.governorate_id) {
            const { data: pharmacies } = await supabase
              .from('pharmacies')
              .select('id')
              .eq('governorate_id', profile.governorate_id);
            
            if (pharmacies) {
              const pharmacyIds = pharmacies.map(p => p.id);
              query = query.in('pharmacy_id', pharmacyIds);
            }
          }
        }

        const { data, error: fetchError } = await query;

        if (fetchError) throw fetchError;
        setOrders(data || []);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'تعذر تحميل الطلبات';
        setError(message);
        console.error('Error fetching orders:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('orders-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders'
        },
        () => {
          fetchOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, userRole]);

  const updateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId);

      if (error) throw error;
      return true;
    } catch (err: unknown) {
      console.error('Error updating order status:', err);
      return false;
    }
  };

  return { orders, loading, error, updateOrderStatus };
};
