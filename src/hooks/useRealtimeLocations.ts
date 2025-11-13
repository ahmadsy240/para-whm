import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

type UserLocationRow = Tables<'user_locations'>;
type ProfileRow = Pick<Tables<'profiles'>, 'id' | 'full_name' | 'phone'>;
type UserRoleRow = Pick<Tables<'user_roles'>, 'user_id' | 'role'>;

export interface UserLocation extends UserLocationRow {
  profiles?: ProfileRow;
  user_roles?: UserRoleRow[];
}

const createUserLocationMap = (rows: UserLocationRow[] | null): UserLocationRow[] => {
  if (!rows || rows.length === 0) return [];
  const byUser = new Map<string, UserLocationRow>();
  rows.forEach((row) => {
    if (!byUser.has(row.user_id)) {
      byUser.set(row.user_id, row);
    }
  });
  return Array.from(byUser.values());
};

export const useRealtimeLocations = () => {
  const [locations, setLocations] = useState<UserLocation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLocations = async () => {
      try {
        const { data: locationRows, error: locError } = await supabase
          .from('user_locations')
          .select('*')
          .eq('is_active', true)
          .order('recorded_at', { ascending: false });

        if (locError) throw locError;

        const latestLocations = createUserLocationMap(locationRows ?? []);
        const userIds = latestLocations.map((loc) => loc.user_id);

        if (userIds.length === 0) {
          setLocations([]);
          return;
        }

        const [{ data: profilesRows }, { data: roleRows }] = await Promise.all([
          supabase.from('profiles').select('id, full_name, phone').in('id', userIds),
          supabase.from('user_roles').select('user_id, role').in('user_id', userIds),
        ]);

        const profileMap = new Map<string, ProfileRow>();
        (profilesRows ?? []).forEach((profile) => {
          profileMap.set(profile.id, profile);
        });

        const rolesMap = new Map<string, UserRoleRow[]>();
        (roleRows ?? []).forEach((role) => {
          const current = rolesMap.get(role.user_id) ?? [];
          current.push(role);
          rolesMap.set(role.user_id, current);
        });

        const enrichedLocations: UserLocation[] = latestLocations.map((loc) => ({
          ...loc,
          profiles: profileMap.get(loc.user_id),
          user_roles: rolesMap.get(loc.user_id) ?? [],
        }));

        setLocations(enrichedLocations);
      } catch (error) {
        console.error('Error fetching locations:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchLocations();

    const channel = supabase
      .channel('location-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'user_locations',
        },
        async (payload) => {
          const newLocation = payload.new as UserLocationRow;

          const [{ data: profileRow }, { data: roleRows }] = await Promise.all([
            supabase
              .from('profiles')
              .select('id, full_name, phone')
              .eq('id', newLocation.user_id)
              .maybeSingle(),
            supabase.from('user_roles').select('user_id, role').eq('user_id', newLocation.user_id),
          ]);

          const enrichedLocation: UserLocation = {
            ...newLocation,
            profiles: profileRow ?? undefined,
            user_roles: roleRows ?? [],
          };

          setLocations((prev) => {
            const filtered = prev.filter((loc) => loc.user_id !== enrichedLocation.user_id);
            return [...filtered, enrichedLocation];
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const sortedLocations = useMemo(
    () =>
      [...locations].sort(
        (a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
      ),
    [locations],
  );

  return { locations: sortedLocations, loading };
};
