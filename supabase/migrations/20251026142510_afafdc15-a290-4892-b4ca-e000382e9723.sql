-- Fix has_role function to use app_role enum
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;

-- Create supports table
CREATE TABLE IF NOT EXISTS public.supports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id UUID NOT NULL,
  to_user_id UUID NOT NULL,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  song_id UUID REFERENCES public.songs(id) ON DELETE SET NULL,
  album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL,
  playlist_id UUID REFERENCES public.playlists(id) ON DELETE SET NULL,
  message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.supports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view supports they sent" ON public.supports;
DROP POLICY IF EXISTS "Users can view supports they received" ON public.supports;
DROP POLICY IF EXISTS "Users can create supports" ON public.supports;
DROP POLICY IF EXISTS "Admins can view all supports" ON public.supports;

CREATE POLICY "Users can view supports they sent"
  ON public.supports FOR SELECT
  USING (auth.uid() = from_user_id);

CREATE POLICY "Users can view supports they received"
  ON public.supports FOR SELECT
  USING (auth.uid() = to_user_id);

CREATE POLICY "Users can create supports"
  ON public.supports FOR INSERT
  WITH CHECK (auth.uid() = from_user_id);

CREATE POLICY "Admins can view all supports"
  ON public.supports FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Create promotions table
CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  content_type TEXT NOT NULL CHECK (content_type IN ('song', 'album', 'playlist')),
  content_id UUID NOT NULL,
  coin_cost DECIMAL(10, 2) NOT NULL CHECK (coin_cost > 0),
  duration_days INTEGER NOT NULL CHECK (duration_days > 0),
  start_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  end_date TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  views INTEGER DEFAULT 0,
  clicks INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own promotions" ON public.promotions;
DROP POLICY IF EXISTS "Users can create their own promotions" ON public.promotions;
DROP POLICY IF EXISTS "Users can update their own promotions" ON public.promotions;
DROP POLICY IF EXISTS "Admins can manage all promotions" ON public.promotions;
DROP POLICY IF EXISTS "Everyone can view active promotions" ON public.promotions;

CREATE POLICY "Users can view their own promotions"
  ON public.promotions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own promotions"
  ON public.promotions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own promotions"
  ON public.promotions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all promotions"
  ON public.promotions FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Everyone can view active promotions"
  ON public.promotions FOR SELECT
  USING (status = 'active' AND end_date > now());

-- Create reports table
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id UUID NOT NULL,
  reported_content_type TEXT NOT NULL CHECK (reported_content_type IN ('song', 'album', 'playlist', 'user', 'comment')),
  reported_content_id UUID NOT NULL,
  reason TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
  admin_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID
);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can create reports" ON public.reports;
DROP POLICY IF EXISTS "Users can view their own reports" ON public.reports;
DROP POLICY IF EXISTS "Admins can manage all reports" ON public.reports;

CREATE POLICY "Users can create reports"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_user_id);

CREATE POLICY "Users can view their own reports"
  ON public.reports FOR SELECT
  USING (auth.uid() = reporter_user_id);

CREATE POLICY "Admins can manage all reports"
  ON public.reports FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_supports_from_user_id ON public.supports(from_user_id);
CREATE INDEX IF NOT EXISTS idx_supports_to_user_id ON public.supports(to_user_id);
CREATE INDEX IF NOT EXISTS idx_promotions_user_id ON public.promotions(user_id);
CREATE INDEX IF NOT EXISTS idx_promotions_status_end_date ON public.promotions(status, end_date);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_reporter ON public.reports(reporter_user_id);