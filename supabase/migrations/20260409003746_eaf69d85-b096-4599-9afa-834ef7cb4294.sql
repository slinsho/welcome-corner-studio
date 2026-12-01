
-- Discover cards for admin-managed homepage section
CREATE TABLE public.discover_cards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  emoji TEXT NOT NULL DEFAULT '🎵',
  link_path TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.discover_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view active discover cards"
ON public.discover_cards FOR SELECT TO public
USING (is_active = true);

CREATE POLICY "Admins can manage discover cards"
ON public.discover_cards FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Add ends_at to listening_rooms for room duration
ALTER TABLE public.listening_rooms
ADD COLUMN ends_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Add unique constraint for room_participants upsert
ALTER TABLE public.room_participants
ADD CONSTRAINT room_participants_room_user_unique UNIQUE (room_id, user_id);
