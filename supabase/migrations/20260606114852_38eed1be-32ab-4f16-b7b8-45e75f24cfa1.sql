
-- 1. Profiles: verification flag
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT false;

-- 2. video_posts: Lib-Tube long-form support
ALTER TABLE public.video_posts
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS is_libtube BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS dislike_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS view_count INTEGER NOT NULL DEFAULT 0;

-- 3. Update cleanup to skip Lib-Tube videos
CREATE OR REPLACE FUNCTION public.cleanup_old_video_posts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  DELETE FROM public.video_posts
   WHERE is_libtube = false
     AND created_at < (now() - INTERVAL '24 hours');
END;
$function$;

-- 4. Video dislikes table
CREATE TABLE IF NOT EXISTS public.video_dislikes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL REFERENCES public.video_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (video_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.video_dislikes TO authenticated;
GRANT ALL ON public.video_dislikes TO service_role;
ALTER TABLE public.video_dislikes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone can view dislikes" ON public.video_dislikes FOR SELECT USING (true);
CREATE POLICY "users can dislike" ON public.video_dislikes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users can undislike" ON public.video_dislikes FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.video_dislike_count_trigger()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE video_posts SET dislike_count = dislike_count + 1 WHERE id = NEW.video_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE video_posts SET dislike_count = GREATEST(dislike_count - 1, 0) WHERE id = OLD.video_id;
  END IF;
  RETURN NULL;
END; $$;
DROP TRIGGER IF EXISTS trg_video_dislikes_ai ON public.video_dislikes;
CREATE TRIGGER trg_video_dislikes_ai AFTER INSERT ON public.video_dislikes
  FOR EACH ROW EXECUTE FUNCTION public.video_dislike_count_trigger();
DROP TRIGGER IF EXISTS trg_video_dislikes_ad ON public.video_dislikes;
CREATE TRIGGER trg_video_dislikes_ad AFTER DELETE ON public.video_dislikes
  FOR EACH ROW EXECUTE FUNCTION public.video_dislike_count_trigger();

-- 5. Creator verification requests
CREATE TABLE IF NOT EXISTS public.creator_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  full_legal_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  national_id_number TEXT NOT NULL,
  id_document_url TEXT,
  selfie_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  rejection_reason TEXT,
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.creator_verifications TO authenticated;
GRANT ALL ON public.creator_verifications TO service_role;
ALTER TABLE public.creator_verifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users view own verification" ON public.creator_verifications
  FOR SELECT TO authenticated USING (auth.uid() = user_id OR has_role(auth.uid(),'admin'));
CREATE POLICY "users submit own verification" ON public.creator_verifications
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own pending" ON public.creator_verifications
  FOR UPDATE TO authenticated USING (auth.uid() = user_id AND status = 'pending');
CREATE POLICY "admins manage all verifications" ON public.creator_verifications
  FOR ALL TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

CREATE TRIGGER update_creator_verifications_updated_at
  BEFORE UPDATE ON public.creator_verifications
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- When admin approves, flip the profile flag
CREATE OR REPLACE FUNCTION public.sync_verification_to_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS DISTINCT FROM 'approved') THEN
    UPDATE public.profiles SET is_verified = true WHERE id = NEW.user_id;
  ELSIF NEW.status = 'rejected' AND (OLD.status IS DISTINCT FROM 'rejected') THEN
    UPDATE public.profiles SET is_verified = false WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_sync_verification ON public.creator_verifications;
CREATE TRIGGER trg_sync_verification AFTER UPDATE ON public.creator_verifications
  FOR EACH ROW EXECUTE FUNCTION public.sync_verification_to_profile();

-- 6. Update coin reward logic - creator-only, 1 coin per play
-- (Client code will call add_coins_to_user directly with the new amount)

-- 7. Bump min payout to 15385 coins (~ 20 USD at 0.0013 USD/coin)
CREATE OR REPLACE FUNCTION public.request_payout(p_amount numeric, p_method text, p_account_name text, p_account_number text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_balance numeric;
  v_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF p_amount IS NULL OR p_amount < 15385 THEN RAISE EXCEPTION 'Minimum payout is 15385 coins (~20 USD)'; END IF;
  IF p_method NOT IN ('orange_money','mtn_momo','bank_transfer') THEN RAISE EXCEPTION 'Invalid method'; END IF;
  IF length(coalesce(p_account_name,'')) < 2 OR length(coalesce(p_account_number,'')) < 4 THEN
    RAISE EXCEPTION 'Account details required';
  END IF;

  SELECT balance INTO v_balance FROM coin_balances WHERE user_id = v_user FOR UPDATE;
  IF coalesce(v_balance,0) < p_amount THEN RAISE EXCEPTION 'Insufficient coin balance'; END IF;

  UPDATE coin_balances
    SET balance = balance - p_amount,
        total_spent = total_spent + p_amount,
        updated_at = now()
    WHERE user_id = v_user;

  INSERT INTO coin_transactions (user_id, amount, transaction_type, description)
  VALUES (v_user, -p_amount, 'payout_request', 'Cash-out via ' || p_method);

  INSERT INTO payout_requests (user_id, amount, method, account_name, account_number)
  VALUES (v_user, p_amount, p_method, p_account_name, p_account_number)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$function$;

-- 8. Helper: is_verified_creator (admin OR is_verified)
CREATE OR REPLACE FUNCTION public.is_verified_creator(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT
    has_role(_user_id,'admin')
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id AND is_verified = true);
$$;
