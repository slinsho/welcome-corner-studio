GRANT SELECT ON public.video_posts TO anon;
GRANT SELECT, INSERT, DELETE ON public.video_posts TO authenticated;
GRANT ALL ON public.video_posts TO service_role;