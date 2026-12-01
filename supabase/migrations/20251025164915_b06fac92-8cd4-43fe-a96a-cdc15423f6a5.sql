-- Create app_role enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'creator', 'user');

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles (prevents RLS recursion)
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

-- RLS policies for user_roles
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage all roles"
  ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Create albums table
CREATE TABLE public.albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  cover_url TEXT,
  genre TEXT,
  release_date TIMESTAMP WITH TIME ZONE,
  play_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Albums are viewable by everyone"
  ON public.albums FOR SELECT
  USING (true);

CREATE POLICY "Users can create their own albums"
  ON public.albums FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own albums"
  ON public.albums FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own albums"
  ON public.albums FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can delete any album"
  ON public.albums FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- Add album_id to songs table
ALTER TABLE public.songs ADD COLUMN album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL;

-- Create coin_balances table
CREATE TABLE public.coin_balances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  balance DECIMAL(10, 2) DEFAULT 0.00 NOT NULL CHECK (balance >= 0),
  total_earned DECIMAL(10, 2) DEFAULT 0.00 NOT NULL,
  total_spent DECIMAL(10, 2) DEFAULT 0.00 NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.coin_balances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own balance"
  ON public.coin_balances FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own balance"
  ON public.coin_balances FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all balances"
  ON public.coin_balances FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Create coin_transactions table
CREATE TABLE public.coin_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('earn_listen', 'earn_stream', 'spend_promotion', 'support_sent', 'support_received')),
  related_user_id UUID,
  related_song_id UUID REFERENCES public.songs(id) ON DELETE SET NULL,
  related_album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL,
  related_playlist_id UUID REFERENCES public.playlists(id) ON DELETE SET NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.coin_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own transactions"
  ON public.coin_transactions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System can create transactions"
  ON public.coin_transactions FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can view all transactions"
  ON public.coin_transactions FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Create supports table (for artist support/donations)
CREATE TABLE public.supports (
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
CREATE TABLE public.promotions (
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

-- Create reports table for content moderation
CREATE TABLE public.reports (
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

CREATE POLICY "Users can create reports"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_user_id);

CREATE POLICY "Users can view their own reports"
  ON public.reports FOR SELECT
  USING (auth.uid() = reporter_user_id);

CREATE POLICY "Admins can manage all reports"
  ON public.reports FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Create trigger for album updated_at
CREATE TRIGGER update_albums_updated_at
  BEFORE UPDATE ON public.albums
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger for coin_balances updated_at
CREATE TRIGGER update_coin_balances_updated_at
  BEFORE UPDATE ON public.coin_balances
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for performance
CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_role ON public.user_roles(role);
CREATE INDEX idx_albums_user_id ON public.albums(user_id);
CREATE INDEX idx_songs_album_id ON public.songs(album_id);
CREATE INDEX idx_coin_balances_user_id ON public.coin_balances(user_id);
CREATE INDEX idx_coin_transactions_user_id ON public.coin_transactions(user_id);
CREATE INDEX idx_coin_transactions_created_at ON public.coin_transactions(created_at);
CREATE INDEX idx_supports_from_user_id ON public.supports(from_user_id);
CREATE INDEX idx_supports_to_user_id ON public.supports(to_user_id);
CREATE INDEX idx_promotions_user_id ON public.promotions(user_id);
CREATE INDEX idx_promotions_status_end_date ON public.promotions(status, end_date);
CREATE INDEX idx_reports_status ON public.reports(status);