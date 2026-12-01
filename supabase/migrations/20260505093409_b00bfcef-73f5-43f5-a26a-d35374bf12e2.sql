
-- ============= BATTLES: unique vote constraint + clearer errors =============
ALTER TABLE public.battle_votes
  ADD CONSTRAINT battle_votes_unique_user_battle UNIQUE (battle_id, user_id);

CREATE OR REPLACE FUNCTION public.cast_battle_vote(p_battle_id uuid, p_voted_song_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_song_a UUID; v_song_b UUID; v_status TEXT;
  v_ends_at TIMESTAMPTZ; v_cost NUMERIC; v_balance NUMERIC;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT song_a_id, song_b_id, status, ends_at, COALESCE(vote_cost,0)
  INTO v_song_a, v_song_b, v_status, v_ends_at, v_cost
  FROM battles WHERE id = p_battle_id;

  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Battle not found';
  END IF;
  IF v_status != 'active' OR v_ends_at <= now() THEN
    RAISE EXCEPTION 'Battle is not active';
  END IF;
  IF p_voted_song_id != v_song_a AND p_voted_song_id != v_song_b THEN
    RAISE EXCEPTION 'Invalid song selection';
  END IF;
  IF EXISTS (SELECT 1 FROM battle_votes WHERE battle_id = p_battle_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'You already voted in this battle';
  END IF;

  -- Ensure wallet exists
  INSERT INTO coin_balances (user_id, balance, total_earned, total_spent)
  VALUES (auth.uid(), 0, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  IF v_cost > 0 THEN
    SELECT balance INTO v_balance FROM coin_balances WHERE user_id = auth.uid() FOR UPDATE;
    IF COALESCE(v_balance,0) < v_cost THEN
      RAISE EXCEPTION 'Not enough coins (need %, have %)', v_cost, COALESCE(v_balance,0);
    END IF;
    UPDATE coin_balances
      SET balance = balance - v_cost, total_spent = total_spent + v_cost, updated_at = now()
      WHERE user_id = auth.uid();
    INSERT INTO coin_transactions (user_id, amount, transaction_type, related_song_id, description)
    VALUES (auth.uid(), -v_cost, 'battle_vote_stake', p_voted_song_id, 'Staked coins to vote in a music battle');
  END IF;

  INSERT INTO battle_votes (battle_id, user_id, voted_song_id)
  VALUES (p_battle_id, auth.uid(), p_voted_song_id);

  IF p_voted_song_id = v_song_a THEN
    UPDATE battles SET song_a_votes = song_a_votes + 1, prize_pool = prize_pool + v_cost WHERE id = p_battle_id;
  ELSE
    UPDATE battles SET song_b_votes = song_b_votes + 1, prize_pool = prize_pool + v_cost WHERE id = p_battle_id;
  END IF;

  PERFORM add_coins_to_user(auth.uid(), 1, 'battle_vote', NULL, p_voted_song_id, NULL, NULL,
    'Earned 1 coin for voting in a music battle');

  RETURN TRUE;
END;
$function$;

-- ============= STORAGE: videos =============
INSERT INTO storage.buckets (id, name, public)
VALUES ('videos', 'videos', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can view videos"
ON storage.objects FOR SELECT
USING (bucket_id = 'videos');

CREATE POLICY "Authenticated can upload videos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'videos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Owners can delete videos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'videos' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ============= VIDEO POSTS =============
CREATE TABLE public.video_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  caption TEXT,
  duration INTEGER NOT NULL DEFAULT 0,
  like_count INTEGER NOT NULL DEFAULT 0,
  comment_count INTEGER NOT NULL DEFAULT 0,
  gift_count INTEGER NOT NULL DEFAULT 0,
  coins_earned NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.video_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone can view videos" ON public.video_posts FOR SELECT USING (true);
CREATE POLICY "Users can post their own videos" ON public.video_posts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owners can delete their videos" ON public.video_posts FOR DELETE USING (auth.uid() = user_id OR has_role(auth.uid(),'admin'));
CREATE INDEX idx_video_posts_created ON public.video_posts(created_at DESC);

-- ============= LIKES =============
CREATE TABLE public.video_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (video_id, user_id)
);
ALTER TABLE public.video_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone can view likes" ON public.video_likes FOR SELECT USING (true);
CREATE POLICY "Users can like" ON public.video_likes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unlike" ON public.video_likes FOR DELETE USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.video_like_count_trigger()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE video_posts SET like_count = like_count + 1 WHERE id = NEW.video_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE video_posts SET like_count = GREATEST(like_count - 1, 0) WHERE id = OLD.video_id;
  END IF;
  RETURN NULL;
END; $$;
CREATE TRIGGER trg_video_likes_count
AFTER INSERT OR DELETE ON public.video_likes
FOR EACH ROW EXECUTE FUNCTION public.video_like_count_trigger();

-- ============= COMMENTS =============
CREATE TABLE public.video_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL,
  user_id UUID NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.video_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone can view video comments" ON public.video_comments FOR SELECT USING (true);
CREATE POLICY "Users can comment" ON public.video_comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owners can delete their comment" ON public.video_comments FOR DELETE USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.video_comment_count_trigger()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE video_posts SET comment_count = comment_count + 1 WHERE id = NEW.video_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE video_posts SET comment_count = GREATEST(comment_count - 1, 0) WHERE id = OLD.video_id;
  END IF;
  RETURN NULL;
END; $$;
CREATE TRIGGER trg_video_comments_count
AFTER INSERT OR DELETE ON public.video_comments
FOR EACH ROW EXECUTE FUNCTION public.video_comment_count_trigger();

-- ============= GIFT CATALOG =============
CREATE TABLE public.gift_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  emoji TEXT NOT NULL,
  image_url TEXT,
  price NUMERIC NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.gift_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone can view gifts" ON public.gift_catalog FOR SELECT USING (is_active = true OR has_role(auth.uid(),'admin'));
CREATE POLICY "Admins manage gifts" ON public.gift_catalog FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

INSERT INTO public.gift_catalog (name, emoji, price, position) VALUES
  ('Rose', '🌹', 1, 1),
  ('Heart', '❤️', 2, 2),
  ('Coffee', '☕', 5, 3),
  ('Star', '⭐', 10, 4),
  ('Fire', '🔥', 25, 5),
  ('Diamond', '💎', 50, 6),
  ('Crown', '👑', 100, 7),
  ('Rocket', '🚀', 250, 8),
  ('Lion', '🦁', 500, 9),
  ('Trophy', '🏆', 1000, 10);

-- ============= VIDEO GIFTS =============
CREATE TABLE public.video_gifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL,
  gift_id UUID NOT NULL,
  sender_id UUID NOT NULL,
  recipient_id UUID NOT NULL,
  amount NUMERIC NOT NULL,
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.video_gifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone can view gifts sent" ON public.video_gifts FOR SELECT USING (true);
-- Inserts go through RPC only

CREATE OR REPLACE FUNCTION public.send_video_gift(p_video_id uuid, p_gift_id uuid, p_message text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_sender UUID := auth.uid();
  v_recipient UUID; v_price NUMERIC; v_balance NUMERIC; v_active BOOLEAN;
BEGIN
  IF v_sender IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  SELECT user_id INTO v_recipient FROM video_posts WHERE id = p_video_id;
  IF v_recipient IS NULL THEN RAISE EXCEPTION 'Video not found'; END IF;
  IF v_recipient = v_sender THEN RAISE EXCEPTION 'Cannot gift your own video'; END IF;

  SELECT price, is_active INTO v_price, v_active FROM gift_catalog WHERE id = p_gift_id;
  IF v_price IS NULL OR v_active = false THEN RAISE EXCEPTION 'Gift not available'; END IF;

  INSERT INTO coin_balances (user_id, balance, total_earned, total_spent)
  VALUES (v_sender, 0, 0, 0) ON CONFLICT (user_id) DO NOTHING;

  SELECT balance INTO v_balance FROM coin_balances WHERE user_id = v_sender FOR UPDATE;
  IF COALESCE(v_balance,0) < v_price THEN
    RAISE EXCEPTION 'Not enough coins (need %, have %)', v_price, COALESCE(v_balance,0);
  END IF;

  UPDATE coin_balances SET balance = balance - v_price, total_spent = total_spent + v_price, updated_at = now()
    WHERE user_id = v_sender;
  INSERT INTO coin_transactions (user_id, amount, transaction_type, related_user_id, description)
  VALUES (v_sender, -v_price, 'video_gift_sent', v_recipient, 'Sent video gift');

  PERFORM add_coins_to_user(v_recipient, v_price, 'video_gift_received', v_sender, NULL, NULL, NULL,
    'Received video gift');

  INSERT INTO video_gifts (video_id, gift_id, sender_id, recipient_id, amount, message)
  VALUES (p_video_id, p_gift_id, v_sender, v_recipient, v_price, p_message);

  UPDATE video_posts SET gift_count = gift_count + 1, coins_earned = coins_earned + v_price
    WHERE id = p_video_id;

  RETURN TRUE;
END; $$;
