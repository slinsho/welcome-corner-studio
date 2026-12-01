
ALTER TABLE public.video_posts
  ADD COLUMN IF NOT EXISTS is_short BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_video_posts_is_short ON public.video_posts (is_short);

CREATE OR REPLACE FUNCTION public.cleanup_old_video_posts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  DELETE FROM public.video_posts
   WHERE is_libtube = false
     AND is_short = false
     AND created_at < (now() - INTERVAL '24 hours');
END;
$function$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'cleanup-ended-reels-hourly') THEN
    PERFORM cron.unschedule('cleanup-ended-reels-hourly');
  END IF;
  PERFORM cron.schedule(
    'cleanup-ended-reels-hourly',
    '0 * * * *',
    $c$ SELECT public.cleanup_old_video_posts(); $c$
  );
END $$;
