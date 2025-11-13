import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Warehouse {
  id: string;
  name_en: string;
  name_ar: string;
  code: string;
  address: string;
  phone: string;
  email?: string;
  capacity?: number;
  is_active: boolean;
  governorate_id: string;
  region_id: string;
  manager_id?: string;
  latitude?: number;
  longitude?: number;
  governorates?: {
    name_en: string;
    name_ar: string;
  };
  profiles?: {
    full_name: string;
  };
}

export const useWarehouses = () => {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchWarehouses = async () => {
      try {
        setLoading(true);
        const { data, error: fetchError } = await supabase
          .from('warehouses')
          .select(`
            *,
            governorates:governorate_id (name_en, name_ar)
          `)
          .eq('is_active', true)
          .order('created_at', { ascending: false });

        if (fetchError) throw fetchError;
        
        // Fetch manager details separately
        if (data) {
          const enrichedData = await Promise.all(
            data.map(async (warehouse: any) => {
              if (warehouse.manager_id) {
                const { data: managerData } = await supabase
                  .from('profiles')
                  .select('full_name')
                  .eq('id', warehouse.manager_id)
                  .single();
                return { ...warehouse, profiles: managerData };
              }
              return warehouse;
            })
          );
          setWarehouses(enrichedData as any);
        }
      } catch (err: any) {
        setError(err.message);
        console.error('Error fetching warehouses:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchWarehouses();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('warehouses-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'warehouses'
        },
        () => {
          fetchWarehouses();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { warehouses, loading, error };
};
