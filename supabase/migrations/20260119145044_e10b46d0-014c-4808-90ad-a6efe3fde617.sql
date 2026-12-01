-- Fix CHECK constraints for notifications.type and promotions.status
-- 1) notifications.type: allow 'thank_you' (and keep existing values).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'notifications'
      AND c.conname = 'notifications_type_check'
  ) THEN
    ALTER TABLE public.notifications DROP CONSTRAINT notifications_type_check;
  END IF;
END $$;

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_type_check
  CHECK (type IN (
    'support',
    'thank_you',
    'follow',
    'like',
    'comment',
    'promotion',
    'system'
  ));

-- 2) promotions.status: allow 'pending' (and common lifecycle statuses)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'promotions'
      AND c.conname = 'promotions_status_check'
  ) THEN
    ALTER TABLE public.promotions DROP CONSTRAINT promotions_status_check;
  END IF;
END $$;

ALTER TABLE public.promotions
  ADD CONSTRAINT promotions_status_check
  CHECK (status IN (
    'pending',
    'active',
    'rejected',
    'expired'
  ));

-- Ensure default aligns with constraint
ALTER TABLE public.promotions
  ALTER COLUMN status SET DEFAULT 'active';
