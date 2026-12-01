ALTER TABLE public.room_messages ADD COLUMN IF NOT EXISTS message_type text NOT NULL DEFAULT 'message';
ALTER TABLE public.discover_cards ADD COLUMN IF NOT EXISTS description text;