-- Phase 3: GPS Tracking, Performance Analysis, and Activity Logging

-- =====================================================
-- 1. User Locations Table (GPS Tracking)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.user_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  latitude NUMERIC(10, 8) NOT NULL,
  longitude NUMERIC(11, 8) NOT NULL,
  accuracy NUMERIC(6, 2), -- GPS accuracy in meters
  altitude NUMERIC(8, 2), -- altitude in meters
  heading NUMERIC(5, 2), -- direction in degrees (0-360)
  speed NUMERIC(6, 2), -- speed in km/h
  battery_level INTEGER, -- battery percentage (0-100)
  is_active BOOLEAN DEFAULT true,
  recorded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for efficient location queries
CREATE INDEX idx_user_locations_user_id ON public.user_locations(user_id);
CREATE INDEX idx_user_locations_recorded_at ON public.user_locations(recorded_at DESC);
CREATE INDEX idx_user_locations_user_recorded ON public.user_locations(user_id, recorded_at DESC);
CREATE INDEX idx_user_locations_coords ON public.user_locations(latitude, longitude);

-- Enable RLS
ALTER TABLE public.user_locations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_locations
CREATE POLICY "Admins can view all locations"
  ON public.user_locations FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Supervisors can view locations in their governorate"
  ON public.user_locations FOR SELECT
  USING (
    has_role(auth.uid(), 'supervisor') AND
    user_id IN (
      SELECT id FROM public.profiles
      WHERE governorate_id IN (
        SELECT governorate_id FROM public.profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can insert their own location"
  ON public.user_locations FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can view their own locations"
  ON public.user_locations FOR SELECT
  USING (user_id = auth.uid());

-- =====================================================
-- 2. Route Tracking Table
-- =====================================================
CREATE TABLE IF NOT EXISTS public.route_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  route_type TEXT NOT NULL CHECK (route_type IN ('delivery', 'visit', 'return', 'other')),
  start_location_lat NUMERIC(10, 8),
  start_location_lng NUMERIC(11, 8),
  end_location_lat NUMERIC(10, 8),
  end_location_lng NUMERIC(11, 8),
  total_distance NUMERIC(10, 2), -- in kilometers
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER, -- calculated duration
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for route tracking
CREATE INDEX idx_route_tracking_user_id ON public.route_tracking(user_id);
CREATE INDEX idx_route_tracking_order_id ON public.route_tracking(order_id);
CREATE INDEX idx_route_tracking_started_at ON public.route_tracking(started_at DESC);

-- Enable RLS
ALTER TABLE public.route_tracking ENABLE ROW LEVEL SECURITY;

-- RLS Policies for route_tracking
CREATE POLICY "Admins can view all routes"
  ON public.route_tracking FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Supervisors can view routes in their governorate"
  ON public.route_tracking FOR SELECT
  USING (
    has_role(auth.uid(), 'supervisor') AND
    user_id IN (
      SELECT id FROM public.profiles
      WHERE governorate_id IN (
        SELECT governorate_id FROM public.profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can manage their own routes"
  ON public.route_tracking FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- =====================================================
-- 3. Performance Metrics Table
-- =====================================================
CREATE TABLE IF NOT EXISTS public.performance_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  metric_date DATE NOT NULL DEFAULT CURRENT_DATE,
  orders_created INTEGER DEFAULT 0,
  orders_delivered INTEGER DEFAULT 0,
  orders_cancelled INTEGER DEFAULT 0,
  total_distance_km NUMERIC(10, 2) DEFAULT 0,
  active_hours NUMERIC(5, 2) DEFAULT 0,
  average_delivery_time_minutes INTEGER,
  customer_visits INTEGER DEFAULT 0,
  on_time_deliveries INTEGER DEFAULT 0,
  late_deliveries INTEGER DEFAULT 0,
  rating_average NUMERIC(3, 2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, metric_date)
);

-- Indexes for performance metrics
CREATE INDEX idx_performance_metrics_user_id ON public.performance_metrics(user_id);
CREATE INDEX idx_performance_metrics_date ON public.performance_metrics(metric_date DESC);
CREATE INDEX idx_performance_metrics_user_date ON public.performance_metrics(user_id, metric_date DESC);

-- Enable RLS
ALTER TABLE public.performance_metrics ENABLE ROW LEVEL SECURITY;

-- RLS Policies for performance_metrics
CREATE POLICY "Admins can view all metrics"
  ON public.performance_metrics FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage all metrics"
  ON public.performance_metrics FOR ALL
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Supervisors can view metrics in their governorate"
  ON public.performance_metrics FOR SELECT
  USING (
    has_role(auth.uid(), 'supervisor') AND
    user_id IN (
      SELECT id FROM public.profiles
      WHERE governorate_id IN (
        SELECT governorate_id FROM public.profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can view their own metrics"
  ON public.performance_metrics FOR SELECT
  USING (user_id = auth.uid());

-- =====================================================
-- 4. Activity Logs Table (Comprehensive Activity Logging)
-- =====================================================
CREATE TYPE activity_type AS ENUM (
  'login',
  'logout',
  'order_created',
  'order_updated',
  'order_status_changed',
  'location_updated',
  'route_started',
  'route_ended',
  'user_created',
  'user_updated',
  'role_changed',
  'pharmacy_created',
  'pharmacy_updated',
  'warehouse_created',
  'warehouse_updated',
  'product_created',
  'product_updated',
  'report_generated',
  'settings_changed',
  'data_exported',
  'other'
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  activity_type activity_type NOT NULL,
  entity_type TEXT, -- e.g., 'order', 'user', 'pharmacy'
  entity_id UUID, -- reference to the affected entity
  action_description TEXT NOT NULL,
  metadata JSONB, -- additional context data
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for activity logs
CREATE INDEX idx_activity_logs_user_id ON public.activity_logs(user_id);
CREATE INDEX idx_activity_logs_created_at ON public.activity_logs(created_at DESC);
CREATE INDEX idx_activity_logs_type ON public.activity_logs(activity_type);
CREATE INDEX idx_activity_logs_entity ON public.activity_logs(entity_type, entity_id);
CREATE INDEX idx_activity_logs_metadata ON public.activity_logs USING GIN(metadata);

-- Enable RLS
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for activity_logs
CREATE POLICY "Admins can view all activity logs"
  ON public.activity_logs FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Supervisors can view logs in their governorate"
  ON public.activity_logs FOR SELECT
  USING (
    has_role(auth.uid(), 'supervisor') AND
    user_id IN (
      SELECT id FROM public.profiles
      WHERE governorate_id IN (
        SELECT governorate_id FROM public.profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can view their own activity logs"
  ON public.activity_logs FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "All authenticated users can insert activity logs"
  ON public.activity_logs FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 5. Triggers and Functions
-- =====================================================

-- Trigger for updated_at on user_locations
CREATE TRIGGER update_user_locations_updated_at
  BEFORE UPDATE ON public.user_locations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger for updated_at on route_tracking
CREATE TRIGGER update_route_tracking_updated_at
  BEFORE UPDATE ON public.route_tracking
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger for updated_at on performance_metrics
CREATE TRIGGER update_performance_metrics_updated_at
  BEFORE UPDATE ON public.performance_metrics
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to calculate route duration when ended
CREATE OR REPLACE FUNCTION public.calculate_route_duration()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.ended_at IS NOT NULL AND OLD.ended_at IS NULL THEN
    NEW.duration_minutes := EXTRACT(EPOCH FROM (NEW.ended_at - NEW.started_at)) / 60;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER calculate_route_duration_trigger
  BEFORE UPDATE ON public.route_tracking
  FOR EACH ROW
  EXECUTE FUNCTION public.calculate_route_duration();

-- Function to log order activities automatically
CREATE OR REPLACE FUNCTION public.log_order_activity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.activity_logs (
      user_id,
      activity_type,
      entity_type,
      entity_id,
      action_description,
      metadata
    ) VALUES (
      NEW.created_by,
      'order_created',
      'order',
      NEW.id,
      'Order ' || NEW.order_number || ' created',
      jsonb_build_object(
        'order_number', NEW.order_number,
        'status', NEW.status,
        'total_amount', NEW.total_amount
      )
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.status != OLD.status THEN
    INSERT INTO public.activity_logs (
      user_id,
      activity_type,
      entity_type,
      entity_id,
      action_description,
      metadata
    ) VALUES (
      auth.uid(),
      'order_status_changed',
      'order',
      NEW.id,
      'Order ' || NEW.order_number || ' status changed from ' || OLD.status || ' to ' || NEW.status,
      jsonb_build_object(
        'order_number', NEW.order_number,
        'old_status', OLD.status,
        'new_status', NEW.status
      )
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER log_order_activity_trigger
  AFTER INSERT OR UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.log_order_activity();

-- Enable realtime for location tracking
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_locations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.route_tracking;
ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_logs;