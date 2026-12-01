-- Grant admin role to the specified user
-- This will run after the user with email smithalfredb.124962@marwadiuniversity.ac exists
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::app_role
FROM auth.users
WHERE email = 'smithalfredb.124962@marwadiuniversity.ac'
ON CONFLICT (user_id, role) DO NOTHING;