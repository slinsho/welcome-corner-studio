-- Ensure storage buckets exist with proper policies
DO $$
BEGIN
  -- Create song-covers bucket if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'song-covers') THEN
    INSERT INTO storage.buckets (id, name, public) 
    VALUES ('song-covers', 'song-covers', true);
  END IF;

  -- Create audio-files bucket if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'audio-files') THEN
    INSERT INTO storage.buckets (id, name, public) 
    VALUES ('audio-files', 'audio-files', true);
  END IF;
END $$;

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Anyone can view song covers" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own song covers" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own song covers" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own song covers" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view audio files" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own audio files" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own audio files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own audio files" ON storage.objects;

-- Song covers policies
CREATE POLICY "Anyone can view song covers"
ON storage.objects FOR SELECT
USING (bucket_id = 'song-covers');

CREATE POLICY "Users can upload their own song covers"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'song-covers' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own song covers"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'song-covers' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own song covers"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'song-covers' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Audio files policies
CREATE POLICY "Anyone can view audio files"
ON storage.objects FOR SELECT
USING (bucket_id = 'audio-files');

CREATE POLICY "Users can upload their own audio files"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'audio-files' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own audio files"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'audio-files' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own audio files"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'audio-files' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);