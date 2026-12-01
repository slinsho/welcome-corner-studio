-- Add foreign key relationship between albums.user_id and profiles.id
ALTER TABLE public.albums 
ADD CONSTRAINT albums_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES public.profiles(id) 
ON DELETE CASCADE;