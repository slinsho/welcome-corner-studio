DROP POLICY IF EXISTS "Anyone can create play records" ON public.plays;
REVOKE INSERT ON TABLE public.plays FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.record_song_play(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_song_play(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_song_play(uuid) TO service_role;