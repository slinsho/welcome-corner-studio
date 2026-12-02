REVOKE ALL ON TABLE public.email_event_deliveries FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.email_event_deliveries TO service_role;