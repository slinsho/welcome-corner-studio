-- Allow admins to delete any file in the song-covers bucket (for hero banner management)
CREATE POLICY "Admins can delete any song cover"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'song-covers'
  AND public.has_role(auth.uid(), 'admin'::public.app_role)
);

-- Allow admins to upload to any path in song-covers (for hero banners)
CREATE POLICY "Admins can upload to song-covers"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'song-covers'
  AND public.has_role(auth.uid(), 'admin'::public.app_role)
);