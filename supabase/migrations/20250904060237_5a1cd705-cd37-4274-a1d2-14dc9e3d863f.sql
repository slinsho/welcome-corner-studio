-- Fix audio-files bucket to be private for security
UPDATE storage.buckets SET public = false WHERE id = 'audio-files';