-- Create storage buckets for audio files and song covers
INSERT INTO storage.buckets (id, name, public) 
VALUES ('audio-files', 'audio-files', false) 
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('song-covers', 'song-covers', true) 
ON CONFLICT (id) DO NOTHING;

-- Create policies for audio files (private)
CREATE POLICY "Users can upload their own audio files" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'audio-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own audio files" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'audio-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own audio files" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'audio-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own audio files" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'audio-files' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create policies for song covers (public readable)
CREATE POLICY "Song covers are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'song-covers');

CREATE POLICY "Users can upload their own song covers" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'song-covers' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own song covers" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'song-covers' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own song covers" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'song-covers' AND auth.uid()::text = (storage.foldername(name))[1]);