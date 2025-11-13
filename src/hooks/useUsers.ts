import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface User {
  id: string;
  full_name?: string;
  email?: string;
  phone?: string;
  avatar_url?: string;
  governorate_id?: string;
  region_id?: string;
  created_at: string;
  user_roles?: Array<{
    role: string;
  }>;
  governorates?: {
    name_en: string;
    name_ar: string;
  };
  regions?: {
    name_en: string;
    name_ar: string;
  };
}

export const useUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const { data, error: fetchError } = await supabase
          .from('profiles')
          .select(`
            *,
            governorates:governorate_id (name_en, name_ar),
            regions:region_id (name_en, name_ar)
          `)
          .order('created_at', { ascending: false });

        if (fetchError) throw fetchError;
        
        // Fetch user roles separately
        if (data) {
          const enrichedData = await Promise.all(
            data.map(async (profile: any) => {
              const { data: rolesData } = await supabase
                .from('user_roles')
                .select('role')
                .eq('user_id', profile.id);
              return { ...profile, user_roles: rolesData || [] };
            })
          );
          setUsers(enrichedData as any);
        }
      } catch (err: any) {
        setError(err.message);
        console.error('Error fetching users:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('profiles-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles'
        },
        () => {
          fetchUsers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { users, loading, error };
};
