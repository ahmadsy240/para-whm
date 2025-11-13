import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Pharmacy {
  id: string;
  name_en: string;
  name_ar: string;
  license_number: string;
  phone: string;
  email?: string;
  address: string;
  is_active: boolean;
  governorate_id: string;
  region_id: string;
  user_id: string;
  latitude?: number;
  longitude?: number;
  governorates?: {
    name_en: string;
    name_ar: string;
  };
  regions?: {
    name_en: string;
    name_ar: string;
  };
  profiles?: {
    full_name: string;
    phone?: string;
  };
}

export const usePharmacies = () => {
  const { userRole } = useAuth();
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPharmacies = async () => {
      try {
        setLoading(true);
        let query = supabase
          .from('pharmacies')
          .select(`
            *,
            governorates:governorate_id (name_en, name_ar),
            regions:region_id (name_en, name_ar)
          `);

        // Admin can see all pharmacies, others see only active ones
        if (userRole !== 'admin') {
          query = query.eq('is_active', true);
        }

        const { data, error: fetchError } = await query.order('name_en', { ascending: true });

        if (fetchError) throw fetchError;
        
        // Fetch user details separately
        if (data) {
          const enrichedData = await Promise.all(
            data.map(async (pharmacy: any) => {
              const { data: userData } = await supabase
                .from('profiles')
                .select('full_name, phone')
                .eq('id', pharmacy.user_id)
                .single();
              return { ...pharmacy, profiles: userData };
            })
          );
          setPharmacies(enrichedData as any);
        }
      } catch (err: any) {
        setError(err.message);
        console.error('Error fetching pharmacies:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPharmacies();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('pharmacies-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'pharmacies'
        },
        () => {
          fetchPharmacies();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userRole]);

  return { pharmacies, loading, error };
};
