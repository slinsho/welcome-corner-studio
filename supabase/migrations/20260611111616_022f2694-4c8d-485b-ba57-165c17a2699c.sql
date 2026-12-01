ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check
  CHECK (type = ANY (ARRAY[
    'like','follow','comment','reply','support','playlist_add',
    'promotion_approved','promotion_rejected','promotion_expired',
    'play_milestone','thank_you',
    'new_song','new_video','room_created'
  ]));