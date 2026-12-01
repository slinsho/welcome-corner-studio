
-- 1. video_bookmarks
CREATE TABLE public.video_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  video_id uuid NOT NULL REFERENCES public.video_posts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, video_id)
);
GRANT SELECT, INSERT, DELETE ON public.video_bookmarks TO authenticated;
GRANT ALL ON public.video_bookmarks TO service_role;
ALTER TABLE public.video_bookmarks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own bookmarks" ON public.video_bookmarks
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 2. video_play_rewards_daily (fraud throttle)
CREATE TABLE public.video_play_rewards_daily (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  viewer_id uuid NOT NULL,
  creator_id uuid NOT NULL,
  reward_date date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
  coins_awarded numeric NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(viewer_id, creator_id, reward_date)
);
GRANT SELECT ON public.video_play_rewards_daily TO authenticated;
GRANT ALL ON public.video_play_rewards_daily TO service_role;
ALTER TABLE public.video_play_rewards_daily ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Viewer can read own throttle" ON public.video_play_rewards_daily
  FOR SELECT USING (auth.uid() = viewer_id);

-- 3. playlist_collaborators
CREATE TABLE public.playlist_collaborators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id uuid NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'editor',
  invited_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(playlist_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.playlist_collaborators TO authenticated;
GRANT ALL ON public.playlist_collaborators TO service_role;
ALTER TABLE public.playlist_collaborators ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View collaborators of accessible playlists" ON public.playlist_collaborators
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND (p.is_public OR p.user_id = auth.uid()))
    OR user_id = auth.uid()
  );
CREATE POLICY "Owner manages collaborators" ON public.playlist_collaborators
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.user_id = auth.uid())
  );
CREATE POLICY "Owner removes collaborators" ON public.playlist_collaborators
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.user_id = auth.uid())
    OR user_id = auth.uid()
  );

-- 4. Add columns
ALTER TABLE public.plays ADD COLUMN IF NOT EXISTS reel_id uuid REFERENCES public.video_posts(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS plays_reel_id_idx ON public.plays(reel_id);

ALTER TABLE public.songs
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;
ALTER TABLE public.albums
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;

ALTER TABLE public.playlists ADD COLUMN IF NOT EXISTS is_collaborative boolean NOT NULL DEFAULT false;

-- 5. Update reward_video_play with fraud throttle (50 coins/day per viewer per creator)
CREATE OR REPLACE FUNCTION public.reward_video_play(p_video_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_owner uuid;
  v_viewer uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'UTC')::date;
  v_awarded numeric;
  v_cap numeric := 50;
  v_amount numeric := 0.20;
BEGIN
  IF v_viewer IS NULL THEN RETURN FALSE; END IF;
  SELECT user_id INTO v_owner FROM public.video_posts WHERE id = p_video_id;
  IF v_owner IS NULL OR v_owner = v_viewer THEN RETURN FALSE; END IF;

  INSERT INTO public.video_play_rewards_daily (viewer_id, creator_id, reward_date, coins_awarded)
  VALUES (v_viewer, v_owner, v_today, 0)
  ON CONFLICT (viewer_id, creator_id, reward_date) DO NOTHING;

  SELECT coins_awarded INTO v_awarded
  FROM public.video_play_rewards_daily
  WHERE viewer_id = v_viewer AND creator_id = v_owner AND reward_date = v_today
  FOR UPDATE;

  IF v_awarded >= v_cap THEN RETURN FALSE; END IF;

  UPDATE public.video_play_rewards_daily
    SET coins_awarded = coins_awarded + v_amount, updated_at = now()
    WHERE viewer_id = v_viewer AND creator_id = v_owner AND reward_date = v_today;

  PERFORM public.add_coins_to_user(
    v_owner, v_amount, 'earn_video_play', v_viewer, NULL, NULL, NULL,
    'Earned 0.20 Xenco Coin from a video play'
  );
  RETURN TRUE;
END;
$$;

-- 6. Notify followers on new song
CREATE OR REPLACE FUNCTION public.notify_followers_new_song()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE v_name text;
BEGIN
  IF NEW.is_published IS DISTINCT FROM true THEN RETURN NEW; END IF;
  SELECT COALESCE(full_name, username, 'An artist') INTO v_name FROM profiles WHERE id = NEW.user_id;
  INSERT INTO notifications (user_id, type, message, from_user_id, song_id)
  SELECT f.follower_id, 'new_song', v_name || ' dropped a new song: ' || NEW.title, NEW.user_id, NEW.id
  FROM follows f WHERE f.following_id = NEW.user_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notify_followers_new_song_trg ON public.songs;
CREATE TRIGGER notify_followers_new_song_trg
  AFTER INSERT ON public.songs FOR EACH ROW EXECUTE FUNCTION public.notify_followers_new_song();

CREATE OR REPLACE FUNCTION public.notify_followers_song_published()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE v_name text;
BEGIN
  IF NEW.is_published = true AND OLD.is_published = false THEN
    SELECT COALESCE(full_name, username, 'An artist') INTO v_name FROM profiles WHERE id = NEW.user_id;
    INSERT INTO notifications (user_id, type, message, from_user_id, song_id)
    SELECT f.follower_id, 'new_song', v_name || ' dropped a new song: ' || NEW.title, NEW.user_id, NEW.id
    FROM follows f WHERE f.following_id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS notify_followers_song_pub_trg ON public.songs;
CREATE TRIGGER notify_followers_song_pub_trg
  AFTER UPDATE OF is_published ON public.songs FOR EACH ROW EXECUTE FUNCTION public.notify_followers_song_published();

-- Notify followers on new video (reels + libtube)
CREATE OR REPLACE FUNCTION public.notify_followers_new_video()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE v_name text; v_kind text;
BEGIN
  SELECT COALESCE(full_name, username, 'A creator') INTO v_name FROM profiles WHERE id = NEW.user_id;
  v_kind := CASE WHEN NEW.is_libtube THEN 'Lib-Tube video' ELSE 'reel' END;
  INSERT INTO notifications (user_id, type, message, from_user_id)
  SELECT f.follower_id, 'new_video', v_name || ' posted a new ' || v_kind, NEW.user_id
  FROM follows f WHERE f.following_id = NEW.user_id;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS notify_followers_new_video_trg ON public.video_posts;
CREATE TRIGGER notify_followers_new_video_trg
  AFTER INSERT ON public.video_posts FOR EACH ROW EXECUTE FUNCTION public.notify_followers_new_video();

-- 7. Collaborative playlist songs RLS: allow collaborators to add/remove
-- (We add policies in addition to existing ones)
CREATE POLICY "Collaborators add songs" ON public.playlist_songs
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.is_collaborative
      AND EXISTS (SELECT 1 FROM public.playlist_collaborators c WHERE c.playlist_id = p.id AND c.user_id = auth.uid()))
  );
CREATE POLICY "Collaborators remove songs" ON public.playlist_songs
  FOR DELETE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.is_collaborative
      AND EXISTS (SELECT 1 FROM public.playlist_collaborators c WHERE c.playlist_id = p.id AND c.user_id = auth.uid()))
  );

-- 8. Publish scheduled function (called by cron / edge)
CREATE OR REPLACE FUNCTION public.publish_scheduled_releases()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE v_count integer := 0; v_n integer;
BEGIN
  UPDATE public.songs SET is_published = true
   WHERE is_published = false AND scheduled_at IS NOT NULL AND scheduled_at <= now();
  GET DIAGNOSTICS v_n = ROW_COUNT; v_count := v_count + v_n;
  UPDATE public.albums SET is_published = true
   WHERE is_published = false AND scheduled_at IS NOT NULL AND scheduled_at <= now();
  GET DIAGNOSTICS v_n = ROW_COUNT; v_count := v_count + v_n;
  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.publish_scheduled_releases() TO service_role;
