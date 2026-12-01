
ALTER TABLE public.playlists ADD COLUMN IF NOT EXISTS view_count integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.increment_playlist_view(p_playlist_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.playlists
     SET view_count = COALESCE(view_count,0) + 1
   WHERE id = p_playlist_id;
END;
$$;
