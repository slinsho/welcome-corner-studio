CREATE OR REPLACE FUNCTION public.cleanup_old_video_posts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Reels are retained until their creator removes them. The existing hourly
  -- schedule can remain in place, but it no longer deletes user content.
  RETURN;
END;
$function$;

CREATE OR REPLACE FUNCTION public.enforce_reel_duration_limit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF COALESCE(NEW.is_libtube, false) = false AND NEW.duration > 60 THEN
    RAISE EXCEPTION 'Reels must be 60 seconds or less';
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.enforce_reel_duration_limit() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS enforce_reel_duration_limit ON public.video_posts;
CREATE TRIGGER enforce_reel_duration_limit
BEFORE INSERT OR UPDATE OF duration, is_libtube ON public.video_posts
FOR EACH ROW
EXECUTE FUNCTION public.enforce_reel_duration_limit();

CREATE INDEX IF NOT EXISTS idx_plays_user_song_created_at
  ON public.plays (user_id, song_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.record_song_play(p_song_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_owner uuid;
  v_album_id uuid;
BEGIN
  IF v_user IS NULL THEN
    RETURN false;
  END IF;

  -- Serialize retries for the same listener/song pair to prevent duplicate counts.
  PERFORM pg_advisory_xact_lock(hashtext(v_user::text), hashtext(p_song_id::text));

  IF EXISTS (
    SELECT 1
    FROM public.plays
    WHERE user_id = v_user
      AND song_id = p_song_id
      AND created_at > now() - interval '30 seconds'
  ) THEN
    RETURN false;
  END IF;

  SELECT user_id, album_id
    INTO v_owner, v_album_id
  FROM public.songs
  WHERE id = p_song_id
    AND is_published = true;

  IF v_owner IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.songs
     SET play_count = COALESCE(play_count, 0) + 1
   WHERE id = p_song_id;

  IF v_album_id IS NOT NULL THEN
    UPDATE public.albums
       SET play_count = COALESCE(play_count, 0) + 1
     WHERE id = v_album_id;
  END IF;

  UPDATE public.profiles
     SET total_plays = COALESCE(total_plays, 0) + 1
   WHERE id = v_owner;

  INSERT INTO public.plays (song_id, user_id, duration_listened)
  VALUES (p_song_id, v_user, 30);

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.record_song_play(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_song_play(uuid) TO authenticated, service_role;