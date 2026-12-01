
-- Create listen_history table to track recently played songs
CREATE TABLE public.listen_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  song_id UUID NOT NULL,
  listened_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  duration_listened INTEGER DEFAULT 0
);

-- Enable RLS
ALTER TABLE public.listen_history ENABLE ROW LEVEL SECURITY;

-- Users can view their own history
CREATE POLICY "Users can view their own listen history"
ON public.listen_history
FOR SELECT
USING (auth.uid() = user_id);

-- Users can insert their own history
CREATE POLICY "Users can insert their own listen history"
ON public.listen_history
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own history
CREATE POLICY "Users can delete their own listen history"
ON public.listen_history
FOR DELETE
USING (auth.uid() = user_id);

-- Index for fast lookups by user
CREATE INDEX idx_listen_history_user_id ON public.listen_history(user_id, listened_at DESC);

-- Index for song lookups
CREATE INDEX idx_listen_history_song_id ON public.listen_history(song_id);

-- Foreign keys
ALTER TABLE public.listen_history
  ADD CONSTRAINT fk_listen_history_song_id FOREIGN KEY (song_id) REFERENCES public.songs(id) ON DELETE CASCADE;

ALTER TABLE public.listen_history
  ADD CONSTRAINT fk_listen_history_user_id FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
