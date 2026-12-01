-- Create function to increment promotion views atomically
CREATE OR REPLACE FUNCTION public.increment_promotion_views(promotion_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE promotions
  SET views = COALESCE(views, 0) + 1
  WHERE id = promotion_id
    AND status = 'active'
    AND end_date > NOW();
END;
$$;

-- Create function to increment promotion clicks atomically
CREATE OR REPLACE FUNCTION public.increment_promotion_clicks(promotion_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE promotions
  SET clicks = COALESCE(clicks, 0) + 1
  WHERE id = promotion_id
    AND status = 'active'
    AND end_date > NOW();
END;
$$;