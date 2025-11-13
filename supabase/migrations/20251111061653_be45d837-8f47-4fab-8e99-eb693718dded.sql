-- Create order status enum
CREATE TYPE order_status AS ENUM (
  'pending',
  'under_review',
  'approved',
  'rejected',
  'preparing',
  'ready_for_delivery',
  'out_for_delivery',
  'delivered',
  'cancelled'
);

-- Create modification type enum
CREATE TYPE modification_type AS ENUM (
  'quantity_changed',
  'item_added',
  'item_removed',
  'gift_added',
  'status_changed',
  'notes_updated'
);

-- Create product categories table
CREATE TABLE public.product_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create products table
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.product_categories(id) ON DELETE SET NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  sku TEXT UNIQUE NOT NULL,
  description TEXT,
  unit_price DECIMAL(10, 2) NOT NULL,
  unit TEXT NOT NULL DEFAULT 'box',
  barcode TEXT,
  manufacturer TEXT,
  requires_prescription BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create orders table
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  pharmacy_id UUID REFERENCES public.pharmacies(id) ON DELETE RESTRICT NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE RESTRICT NOT NULL,
  supervisor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE SET NULL,
  driver_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status order_status NOT NULL DEFAULT 'pending',
  total_amount DECIMAL(12, 2) DEFAULT 0,
  notes TEXT,
  rejection_reason TEXT,
  
  -- Timestamps for each stage
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  submitted_at TIMESTAMP WITH TIME ZONE,
  review_started_at TIMESTAMP WITH TIME ZONE,
  approved_at TIMESTAMP WITH TIME ZONE,
  rejected_at TIMESTAMP WITH TIME ZONE,
  preparing_started_at TIMESTAMP WITH TIME ZONE,
  ready_at TIMESTAMP WITH TIME ZONE,
  picked_up_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  cancelled_at TIMESTAMP WITH TIME ZONE,
  
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create order items table
CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE RESTRICT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price DECIMAL(10, 2) NOT NULL,
  subtotal DECIMAL(12, 2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  is_gift BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create order status history table
CREATE TABLE public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  old_status order_status,
  new_status order_status NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create order modifications table
CREATE TABLE public.order_modifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  modified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  modification_type modification_type NOT NULL,
  field_name TEXT,
  old_value TEXT,
  new_value TEXT,
  item_id UUID,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_modifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for product_categories
CREATE POLICY "Everyone can view active categories"
  ON public.product_categories FOR SELECT
  USING (is_active = true OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage categories"
  ON public.product_categories FOR ALL
  USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for products
CREATE POLICY "Everyone can view active products"
  ON public.products FOR SELECT
  USING (is_active = true OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage products"
  ON public.products FOR ALL
  USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for orders
CREATE POLICY "Admins can view all orders"
  ON public.orders FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Supervisors can view orders in their governorate"
  ON public.orders FOR SELECT
  USING (
    has_role(auth.uid(), 'supervisor') AND
    pharmacy_id IN (
      SELECT id FROM public.pharmacies 
      WHERE governorate_id IN (
        SELECT governorate_id FROM public.profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Representatives can view their orders"
  ON public.orders FOR SELECT
  USING (
    has_role(auth.uid(), 'representative') AND
    created_by = auth.uid()
  );

CREATE POLICY "Pharmacies can view their orders"
  ON public.orders FOR SELECT
  USING (
    has_role(auth.uid(), 'pharmacy') AND
    pharmacy_id IN (
      SELECT id FROM public.pharmacies WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Warehouse managers can view their warehouse orders"
  ON public.orders FOR SELECT
  USING (
    has_role(auth.uid(), 'warehouse_manager') AND
    warehouse_id IN (
      SELECT id FROM public.warehouses WHERE manager_id = auth.uid()
    )
  );

CREATE POLICY "Drivers can view their assigned orders"
  ON public.orders FOR SELECT
  USING (
    has_role(auth.uid(), 'driver') AND
    driver_id = auth.uid()
  );

-- Insert policies for orders
CREATE POLICY "Representatives can create orders"
  ON public.orders FOR INSERT
  WITH CHECK (
    has_role(auth.uid(), 'representative') AND
    created_by = auth.uid()
  );

CREATE POLICY "Pharmacies can create orders"
  ON public.orders FOR INSERT
  WITH CHECK (
    has_role(auth.uid(), 'pharmacy') AND
    pharmacy_id IN (
      SELECT id FROM public.pharmacies WHERE user_id = auth.uid()
    ) AND
    created_by = auth.uid()
  );

-- Update policies for orders
CREATE POLICY "Admins can update all orders"
  ON public.orders FOR UPDATE
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Supervisors can update orders in their governorate"
  ON public.orders FOR UPDATE
  USING (
    has_role(auth.uid(), 'supervisor') AND
    pharmacy_id IN (
      SELECT id FROM public.pharmacies 
      WHERE governorate_id IN (
        SELECT governorate_id FROM public.profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Warehouse managers can update their orders"
  ON public.orders FOR UPDATE
  USING (
    has_role(auth.uid(), 'warehouse_manager') AND
    warehouse_id IN (
      SELECT id FROM public.warehouses WHERE manager_id = auth.uid()
    )
  );

CREATE POLICY "Drivers can update their assigned orders"
  ON public.orders FOR UPDATE
  USING (
    has_role(auth.uid(), 'driver') AND
    driver_id = auth.uid()
  );

-- RLS Policies for order_items
CREATE POLICY "Users can view items of orders they can view"
  ON public.order_items FOR SELECT
  USING (
    order_id IN (SELECT id FROM public.orders)
  );

CREATE POLICY "Users can insert items when creating orders"
  ON public.order_items FOR INSERT
  WITH CHECK (
    order_id IN (SELECT id FROM public.orders)
  );

CREATE POLICY "Users can update items in orders they can update"
  ON public.order_items FOR UPDATE
  USING (
    order_id IN (SELECT id FROM public.orders)
  );

CREATE POLICY "Admins can delete order items"
  ON public.order_items FOR DELETE
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Supervisors can delete items in their orders"
  ON public.order_items FOR DELETE
  USING (
    has_role(auth.uid(), 'supervisor') AND
    order_id IN (SELECT id FROM public.orders)
  );

-- RLS Policies for order_status_history
CREATE POLICY "Users can view status history of orders they can view"
  ON public.order_status_history FOR SELECT
  USING (
    order_id IN (SELECT id FROM public.orders)
  );

CREATE POLICY "Users can insert status history"
  ON public.order_status_history FOR INSERT
  WITH CHECK (
    changed_by = auth.uid()
  );

-- RLS Policies for order_modifications
CREATE POLICY "Users can view modifications of orders they can view"
  ON public.order_modifications FOR SELECT
  USING (
    order_id IN (SELECT id FROM public.orders)
  );

CREATE POLICY "Users can insert modifications"
  ON public.order_modifications FOR INSERT
  WITH CHECK (
    modified_by = auth.uid()
  );

-- Create indexes for performance
CREATE INDEX idx_orders_pharmacy ON public.orders(pharmacy_id);
CREATE INDEX idx_orders_created_by ON public.orders(created_by);
CREATE INDEX idx_orders_supervisor ON public.orders(supervisor_id);
CREATE INDEX idx_orders_warehouse ON public.orders(warehouse_id);
CREATE INDEX idx_orders_driver ON public.orders(driver_id);
CREATE INDEX idx_orders_status ON public.orders(status);
CREATE INDEX idx_orders_created_at ON public.orders(created_at);
CREATE INDEX idx_order_items_order ON public.order_items(order_id);
CREATE INDEX idx_order_items_product ON public.order_items(product_id);
CREATE INDEX idx_order_status_history_order ON public.order_status_history(order_id);
CREATE INDEX idx_order_modifications_order ON public.order_modifications(order_id);
CREATE INDEX idx_products_category ON public.products(category_id);
CREATE INDEX idx_products_sku ON public.products(sku);

-- Create triggers for updated_at
CREATE TRIGGER update_product_categories_updated_at
  BEFORE UPDATE ON public.product_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_order_items_updated_at
  BEFORE UPDATE ON public.order_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to generate order number
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_number TEXT;
  year_part TEXT;
  sequence_part TEXT;
BEGIN
  year_part := TO_CHAR(NOW(), 'YYYY');
  
  SELECT LPAD((COUNT(*) + 1)::TEXT, 6, '0')
  INTO sequence_part
  FROM public.orders
  WHERE EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM NOW());
  
  new_number := 'ORD-' || year_part || '-' || sequence_part;
  
  RETURN new_number;
END;
$$;

-- Create trigger to auto-generate order number
CREATE OR REPLACE FUNCTION public.set_order_number()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.order_number IS NULL OR NEW.order_number = '' THEN
    NEW.order_number := public.generate_order_number();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_order_number_trigger
  BEFORE INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_order_number();

-- Create function to update order timestamps based on status
CREATE OR REPLACE FUNCTION public.update_order_timestamps()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status != OLD.status THEN
    CASE NEW.status
      WHEN 'under_review' THEN
        NEW.review_started_at := NOW();
      WHEN 'approved' THEN
        NEW.approved_at := NOW();
      WHEN 'rejected' THEN
        NEW.rejected_at := NOW();
      WHEN 'preparing' THEN
        NEW.preparing_started_at := NOW();
      WHEN 'ready_for_delivery' THEN
        NEW.ready_at := NOW();
      WHEN 'out_for_delivery' THEN
        NEW.picked_up_at := NOW();
      WHEN 'delivered' THEN
        NEW.delivered_at := NOW();
      WHEN 'cancelled' THEN
        NEW.cancelled_at := NOW();
    END CASE;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_order_timestamps_trigger
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.update_order_timestamps();

-- Create function to log status changes
CREATE OR REPLACE FUNCTION public.log_order_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status != OLD.status THEN
    INSERT INTO public.order_status_history (order_id, changed_by, old_status, new_status)
    VALUES (NEW.id, auth.uid(), OLD.status, NEW.status);
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER log_order_status_change_trigger
  AFTER UPDATE ON public.orders
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.log_order_status_change();

-- Create function to calculate order total
CREATE OR REPLACE FUNCTION public.calculate_order_total(order_uuid UUID)
RETURNS DECIMAL(12, 2)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(SUM(subtotal), 0)
  FROM public.order_items
  WHERE order_id = order_uuid;
$$;

-- Create trigger to update order total when items change
CREATE OR REPLACE FUNCTION public.update_order_total()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.orders
  SET total_amount = public.calculate_order_total(COALESCE(NEW.order_id, OLD.order_id))
  WHERE id = COALESCE(NEW.order_id, OLD.order_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER update_order_total_on_item_insert
  AFTER INSERT ON public.order_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_order_total();

CREATE TRIGGER update_order_total_on_item_update
  AFTER UPDATE ON public.order_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_order_total();

CREATE TRIGGER update_order_total_on_item_delete
  AFTER DELETE ON public.order_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_order_total();