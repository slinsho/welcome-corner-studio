-- Final compatibility columns for current frontend payloads

ALTER TABLE public.battles
  ADD COLUMN IF NOT EXISTS created_by uuid;
UPDATE public.battles SET created_by = COALESCE(created_by, creator_id);

ALTER TABLE public.discover_cards
  ADD COLUMN IF NOT EXISTS emoji text,
  ADD COLUMN IF NOT EXISTS link_path text;

ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS resolved_at timestamptz,
  ADD COLUMN IF NOT EXISTS resolved_by uuid;

ALTER TABLE public.promotions
  ADD COLUMN IF NOT EXISTS duration_days integer,
  ADD COLUMN IF NOT EXISTS coin_cost numeric;
UPDATE public.promotions SET coin_cost = COALESCE(coin_cost, budget), duration_days = COALESCE(duration_days, GREATEST(1, CEIL(EXTRACT(EPOCH FROM (COALESCE(end_date, now()) - start_date)) / 86400.0)::integer));

ALTER TABLE public.activity_feed
  ADD COLUMN IF NOT EXISTS activity_type text,
  ADD COLUMN IF NOT EXISTS related_song_id uuid;
UPDATE public.activity_feed SET activity_type = COALESCE(activity_type, type);
ALTER TABLE public.activity_feed ALTER COLUMN type DROP NOT NULL;
ALTER TABLE public.activity_feed ALTER COLUMN content TYPE jsonb USING CASE WHEN content IS NULL THEN NULL ELSE jsonb_build_object('text', content) END;

ALTER TABLE public.collaborations ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.listening_rooms ALTER COLUMN creator_id DROP NOT NULL;

DROP POLICY IF EXISTS "Users manage own collaborations" ON public.collaborations;
CREATE POLICY "Users manage own collaborations" ON public.collaborations
FOR ALL TO authenticated
USING (auth.uid() = COALESCE(user_id, creator_id) OR auth.uid() = creator_id OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (auth.uid() = COALESCE(user_id, creator_id) OR auth.uid() = creator_id OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Users create rooms" ON public.listening_rooms;
DROP POLICY IF EXISTS "Room creators update rooms" ON public.listening_rooms;
DROP POLICY IF EXISTS "Room creators delete rooms" ON public.listening_rooms;
CREATE POLICY "Users create rooms" ON public.listening_rooms
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = COALESCE(creator_id, host_id) OR auth.uid() = host_id);
CREATE POLICY "Room creators update rooms" ON public.listening_rooms
FOR UPDATE TO authenticated
USING (auth.uid() = COALESCE(creator_id, host_id) OR auth.uid() = host_id)
WITH CHECK (auth.uid() = COALESCE(creator_id, host_id) OR auth.uid() = host_id);
CREATE POLICY "Room creators delete rooms" ON public.listening_rooms
FOR DELETE TO authenticated
USING (auth.uid() = COALESCE(creator_id, host_id) OR auth.uid() = host_id);

CREATE INDEX IF NOT EXISTS idx_reports_reporter_user_id ON public.reports(reporter_user_id);
CREATE INDEX IF NOT EXISTS idx_battles_created_by ON public.battles(created_by);
CREATE INDEX IF NOT EXISTS idx_promotions_user_created ON public.promotions(user_id, created_at DESC);