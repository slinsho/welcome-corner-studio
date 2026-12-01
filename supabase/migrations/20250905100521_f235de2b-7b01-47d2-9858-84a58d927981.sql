-- Make audio-files bucket public for streaming access
UPDATE storage.buckets SET public = true WHERE id = 'audio-files';