-- Assign admin role to the Adminco user
INSERT INTO public.user_roles (user_id, role)
VALUES ('cd528796-7e08-4ca2-99ee-45eee2e59c61', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;