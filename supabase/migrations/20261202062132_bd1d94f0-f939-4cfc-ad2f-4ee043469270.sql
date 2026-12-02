CREATE TABLE public.email_event_deliveries (
  event_key text PRIMARY KEY,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);
GRANT ALL ON public.email_event_deliveries TO service_role;
ALTER TABLE public.email_event_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages email delivery records" ON public.email_event_deliveries FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE TRIGGER update_email_event_deliveries_updated_at BEFORE UPDATE ON public.email_event_deliveries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();