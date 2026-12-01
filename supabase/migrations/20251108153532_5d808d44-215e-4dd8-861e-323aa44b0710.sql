-- Add storage policies for cover-images bucket
DROP POLICY IF EXISTS "Anyone can view cover images" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload cover images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their cover images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their cover images" ON storage.objects;

CREATE POLICY "Anyone can view cover images"
ON storage.objects FOR SELECT
USING (bucket_id = 'cover-images');

CREATE POLICY "Users can upload cover images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'cover-images' AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their cover images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'cover-images' AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can delete their cover images"
ON storage.objects FOR DELETE
USING (bucket_id = 'cover-images' AND auth.uid() IS NOT NULL);

-- Add storage policies for profile-images bucket
DROP POLICY IF EXISTS "Anyone can view profile images" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload profile images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their profile images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their profile images" ON storage.objects;

CREATE POLICY "Anyone can view profile images"
ON storage.objects FOR SELECT
USING (bucket_id = 'profile-images');

CREATE POLICY "Users can upload profile images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'profile-images' AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their profile images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'profile-images' AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can delete their profile images"
ON storage.objects FOR DELETE
USING (bucket_id = 'profile-images' AND auth.uid() IS NOT NULL);