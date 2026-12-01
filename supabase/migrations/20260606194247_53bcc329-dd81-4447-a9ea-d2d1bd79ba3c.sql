ALTER TABLE public.video_posts
  ADD COLUMN IF NOT EXISTS video_volume numeric NOT NULL DEFAULT 1.0,
  ADD COLUMN IF NOT EXISTS song_volume numeric NOT NULL DEFAULT 1.0;