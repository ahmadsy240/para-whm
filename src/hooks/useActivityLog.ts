import { useCallback, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Database, Json } from '@/integrations/supabase/types';

type ActivityType = Database['public']['Enums']['activity_type'];

interface LogActivityParams {
  activityType: ActivityType;
  entityType?: string | null;
  entityId?: string | null;
  description: string;
  metadata?: Json | null;
}

export const useActivityLog = () => {
  const { user } = useAuth();
  const [logging, setLogging] = useState(false);

  const logActivity = useCallback(
    async ({ activityType, entityType, entityId, description, metadata }: LogActivityParams) => {
      if (!user) {
        console.warn('Cannot log activity without authenticated user');
        return false;
      }

      try {
        setLogging(true);
        const { error } = await supabase.from('activity_logs').insert({
          activity_type: activityType,
          entity_type: entityType ?? null,
          entity_id: entityId ?? null,
          action_description: description,
          metadata: metadata ?? null,
          user_id: user.id,
        });

        if (error) throw error;
        return true;
      } catch (error) {
        console.error('Failed to log activity:', error);
        return false;
      } finally {
        setLogging(false);
      }
    },
    [user],
  );

  return { logActivity, logging };
};

