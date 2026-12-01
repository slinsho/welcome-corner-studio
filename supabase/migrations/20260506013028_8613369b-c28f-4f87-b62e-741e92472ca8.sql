
-- 1. Remove rigid transaction_type check (it blocks new types like battle_vote_stake, video_gift_sent/received)
ALTER TABLE public.coin_transactions DROP CONSTRAINT IF EXISTS coin_transactions_transaction_type_check;

-- 2. Allow admins to delete battles + battle_votes (cascade cleanup)
CREATE POLICY "Admins can delete battles" ON public.battles
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete battle votes" ON public.battle_votes
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 3. video_gifts insert policy (sender must be auth.uid())
CREATE POLICY "Senders can insert video gifts" ON public.video_gifts
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = sender_id);

-- 4. Cleanup function for reels older than 24h
CREATE OR REPLACE FUNCTION public.cleanup_old_video_posts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.video_posts WHERE created_at < (now() - INTERVAL '24 hours');
END;
$$;
