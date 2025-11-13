-- Add driver role to app_role enum
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'driver';
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'warehouse_manager';

-- Create governorates table
CREATE TABLE public.governorates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create regions table
CREATE TABLE public.regions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  governorate_id UUID REFERENCES public.governorates(id) ON DELETE CASCADE NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  code TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(governorate_id, code)
);

-- Create pharmacies table
CREATE TABLE public.pharmacies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  license_number TEXT UNIQUE NOT NULL,
  governorate_id UUID REFERENCES public.governorates(id) ON DELETE RESTRICT NOT NULL,
  region_id UUID REFERENCES public.regions(id) ON DELETE RESTRICT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create warehouses table
CREATE TABLE public.warehouses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  governorate_id UUID REFERENCES public.governorates(id) ON DELETE RESTRICT NOT NULL,
  region_id UUID REFERENCES public.regions(id) ON DELETE RESTRICT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  capacity INTEGER,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add governorate_id and region_id to profiles table
ALTER TABLE public.profiles
ADD COLUMN governorate_id UUID REFERENCES public.governorates(id) ON DELETE SET NULL,
ADD COLUMN region_id UUID REFERENCES public.regions(id) ON DELETE SET NULL;

-- Enable RLS
ALTER TABLE public.governorates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharmacies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;

-- RLS Policies for governorates
CREATE POLICY "Everyone can view active governorates"
  ON public.governorates FOR SELECT
  USING (is_active = true OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert governorates"
  ON public.governorates FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update governorates"
  ON public.governorates FOR UPDATE
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete governorates"
  ON public.governorates FOR DELETE
  USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for regions
CREATE POLICY "Everyone can view active regions"
  ON public.regions FOR SELECT
  USING (is_active = true OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert regions"
  ON public.regions FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update regions"
  ON public.regions FOR UPDATE
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete regions"
  ON public.regions FOR DELETE
  USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for pharmacies
CREATE POLICY "Admins can view all pharmacies"
  ON public.pharmacies FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Supervisors can view pharmacies in their governorate"
  ON public.pharmacies FOR SELECT
  USING (
    has_role(auth.uid(), 'supervisor') AND
    governorate_id IN (
      SELECT governorate_id FROM public.profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Representatives can view pharmacies in their region"
  ON public.pharmacies FOR SELECT
  USING (
    has_role(auth.uid(), 'representative') AND
    region_id IN (
      SELECT region_id FROM public.profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can view their own pharmacy"
  ON public.pharmacies FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Admins can insert pharmacies"
  ON public.pharmacies FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update pharmacies"
  ON public.pharmacies FOR UPDATE
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Pharmacy users can update their own pharmacy"
  ON public.pharmacies FOR UPDATE
  USING (user_id = auth.uid());

-- RLS Policies for warehouses
CREATE POLICY "Admins can view all warehouses"
  ON public.warehouses FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Supervisors can view warehouses in their governorate"
  ON public.warehouses FOR SELECT
  USING (
    has_role(auth.uid(), 'supervisor') AND
    governorate_id IN (
      SELECT governorate_id FROM public.profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Warehouse managers can view their warehouse"
  ON public.warehouses FOR SELECT
  USING (manager_id = auth.uid());

CREATE POLICY "Admins can insert warehouses"
  ON public.warehouses FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update warehouses"
  ON public.warehouses FOR UPDATE
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Warehouse managers can update their warehouse"
  ON public.warehouses FOR UPDATE
  USING (manager_id = auth.uid());

-- Create indexes for better performance
CREATE INDEX idx_regions_governorate ON public.regions(governorate_id);
CREATE INDEX idx_pharmacies_governorate ON public.pharmacies(governorate_id);
CREATE INDEX idx_pharmacies_region ON public.pharmacies(region_id);
CREATE INDEX idx_pharmacies_user ON public.pharmacies(user_id);
CREATE INDEX idx_warehouses_governorate ON public.warehouses(governorate_id);
CREATE INDEX idx_warehouses_region ON public.warehouses(region_id);
CREATE INDEX idx_warehouses_manager ON public.warehouses(manager_id);
CREATE INDEX idx_profiles_governorate ON public.profiles(governorate_id);
CREATE INDEX idx_profiles_region ON public.profiles(region_id);

-- Create triggers for updated_at
CREATE TRIGGER update_governorates_updated_at
  BEFORE UPDATE ON public.governorates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_regions_updated_at
  BEFORE UPDATE ON public.regions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_pharmacies_updated_at
  BEFORE UPDATE ON public.pharmacies
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_warehouses_updated_at
  BEFORE UPDATE ON public.warehouses
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();