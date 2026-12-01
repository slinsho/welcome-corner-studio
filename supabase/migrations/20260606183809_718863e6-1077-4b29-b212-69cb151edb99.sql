
ALTER TABLE public.video_posts ADD COLUMN IF NOT EXISTS audio_song_id uuid REFERENCES public.songs(id) ON DELETE SET NULL;
ALTER TABLE public.listening_rooms ADD COLUMN IF NOT EXISTS starts_at timestamptz;

-- Atomic view increment for Lib-Tube videos
CREATE OR REPLACE FUNCTION public.increment_video_view(p_video_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.video_posts
     SET view_count = COALESCE(view_count, 0) + 1
   WHERE id = p_video_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_video_view(uuid) TO anon, authenticated;
