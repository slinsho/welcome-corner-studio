-- Fix coin_balances INSERT policy - should be for authenticated users only
DROP POLICY IF EXISTS "Users can insert their own balance" ON coin_balances;
CREATE POLICY "Users can insert their own balance"
ON coin_balances
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Fix storage policies for audio files
DROP POLICY IF EXISTS "Authenticated users can upload audio files" ON storage.objects;
CREATE POLICY "Authenticated users can upload audio files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'audio-files');

-- Fix storage policies for song covers
DROP POLICY IF EXISTS "Authenticated users can upload song covers" ON storage.objects;
CREATE POLICY "Authenticated users can upload song covers"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'song-covers');

-- Fix storage policies for cover images
DROP POLICY IF EXISTS "Authenticated users can upload cover images" ON storage.objects;
CREATE POLICY "Authenticated users can upload cover images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'cover-images');