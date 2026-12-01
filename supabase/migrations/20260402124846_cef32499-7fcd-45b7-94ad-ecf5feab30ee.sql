
-- Fix: Restrict notification inserts to authenticated users targeting themselves or via from_user_id
DROP POLICY IF EXISTS "System can create notifications" ON public.notifications;
CREATE POLICY "Authenticated users can create notifications"
ON public.notifications
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = from_user_id OR auth.uid() = user_id);

-- Fix: Prevent privilege escalation - only admins can insert roles
CREATE POLICY "Only admins can insert roles"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Fix: Restrict storage uploads to authenticated users only
-- audio-files bucket
DROP POLICY IF EXISTS "Users can upload their own audio files" ON storage.objects;
CREATE POLICY "Authenticated users can upload own audio files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'audio-files' AND (auth.uid())::text = (storage.foldername(name))[1]);

-- song-covers bucket
DROP POLICY IF EXISTS "Users can upload their own song covers" ON storage.objects;
CREATE POLICY "Authenticated users can upload own song covers"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'song-covers' AND (auth.uid())::text = (storage.foldername(name))[1]);
