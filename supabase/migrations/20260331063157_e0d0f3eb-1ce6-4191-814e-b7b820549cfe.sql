
-- 1. Fix plays table: restrict SELECT to own records only
DROP POLICY IF EXISTS "Users can view all plays" ON public.plays;
CREATE POLICY "Users can view their own plays" ON public.plays FOR SELECT USING (auth.uid() = user_id);
-- Allow song owners to view plays for analytics
CREATE POLICY "Song owners can view plays" ON public.plays FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.songs WHERE songs.id = plays.song_id AND songs.user_id = auth.uid())
);
-- Admins can view all plays
CREATE POLICY "Admins can view all plays" ON public.plays FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- 2. Fix coin_balances: remove user UPDATE policy, only server functions should mutate
DROP POLICY IF EXISTS "Users can update their own balance" ON public.coin_balances;

-- 3. Fix coin_transactions: remove open INSERT policy, only server functions should insert
DROP POLICY IF EXISTS "System can create transactions" ON public.coin_transactions;

-- 4. Fix storage policies for cover-images bucket
DROP POLICY IF EXISTS "Users can delete their cover images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their cover images" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload cover images" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload profile images" ON storage.objects;

CREATE POLICY "Users can upload cover images scoped" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'cover-images' AND (auth.uid())::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update cover images scoped" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'cover-images' AND (auth.uid())::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete cover images scoped" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'cover-images' AND (auth.uid())::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can upload profile images scoped" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'profile-images' AND (auth.uid())::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update profile images scoped" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'profile-images' AND (auth.uid())::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete profile images scoped" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'profile-images' AND (auth.uid())::text = (storage.foldername(name))[1]);
