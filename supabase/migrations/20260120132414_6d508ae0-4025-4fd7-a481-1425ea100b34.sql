-- Update the notifications type constraint to include new types
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check CHECK (type IN (
  'like',
  'follow',
  'comment',
  'reply',
  'support',
  'playlist_add',
  'promotion_approved',
  'promotion_rejected',
  'promotion_expired',
  'play_milestone',
  'thank_you'
));

-- Update the promotions status constraint to include 'expired'
ALTER TABLE promotions DROP CONSTRAINT IF EXISTS promotions_status_check;
ALTER TABLE promotions ADD CONSTRAINT promotions_status_check CHECK (status IN ('pending', 'active', 'approved', 'rejected', 'expired'));