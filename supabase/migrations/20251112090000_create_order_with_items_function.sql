-- Function to create orders with items atomically
CREATE OR REPLACE FUNCTION public.create_order_with_items(
  p_pharmacy_id UUID,
  p_created_by UUID,
  p_items JSONB,
  p_notes TEXT DEFAULT NULL
)
RETURNS TABLE(order_id UUID, order_number TEXT)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO public
AS $$
DECLARE
  v_auth_user UUID := auth.uid();
  v_order_id UUID;
  v_order_number TEXT;
  v_item JSONB;
  v_product RECORD;
  v_quantity INTEGER;
  v_is_gift BOOLEAN;
BEGIN
  -- Basic authentication and permission checks
  IF v_auth_user IS NULL THEN
    RAISE EXCEPTION 'Unauthenticated request';
  END IF;

  IF p_created_by IS NULL OR p_created_by <> v_auth_user THEN
    RAISE EXCEPTION 'Creator mismatch';
  END IF;

  IF p_pharmacy_id IS NULL THEN
    RAISE EXCEPTION 'Pharmacy id is required';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order items array cannot be empty';
  END IF;

  -- Ensure the user has permission to create orders
  IF NOT (
    public.has_role(v_auth_user, 'admin') OR
    public.has_role(v_auth_user, 'supervisor') OR
    public.has_role(v_auth_user, 'representative') OR
    public.has_role(v_auth_user, 'pharmacy')
  ) THEN
    RAISE EXCEPTION 'User does not have permission to create orders';
  END IF;

  -- If the user is a pharmacy, ensure the pharmacy belongs to them
  IF public.has_role(v_auth_user, 'pharmacy') THEN
    PERFORM 1
    FROM public.pharmacies
    WHERE id = p_pharmacy_id
      AND user_id = v_auth_user;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Pharmacy does not belong to the authenticated user';
    END IF;
  END IF;

  -- Insert the order and capture identifiers
  INSERT INTO public.orders (pharmacy_id, created_by, notes, submitted_at)
  VALUES (p_pharmacy_id, p_created_by, p_notes, NOW())
  RETURNING id, order_number
  INTO v_order_id, v_order_number;

  -- Loop through each item and insert
  FOR v_item IN
    SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_quantity := COALESCE((v_item->>'quantity')::INTEGER, 0);
    v_is_gift := COALESCE((v_item->>'is_gift')::BOOLEAN, FALSE);

    IF v_quantity <= 0 THEN
      RAISE EXCEPTION 'Quantity must be greater than zero';
    END IF;

    SELECT id, unit_price
    INTO v_product
    FROM public.products
    WHERE id = (v_item->>'product_id')::UUID
      AND is_active = TRUE;

    IF v_product.id IS NULL THEN
      RAISE EXCEPTION 'Product % not found or inactive', v_item->>'product_id';
    END IF;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      quantity,
      unit_price,
      is_gift,
      notes
    )
    VALUES (
      v_order_id,
      v_product.id,
      v_quantity,
      v_product.unit_price,
      v_is_gift,
      v_item->>'notes'
    );
  END LOOP;

  RETURN QUERY SELECT v_order_id, v_order_number;
END;
$$;

