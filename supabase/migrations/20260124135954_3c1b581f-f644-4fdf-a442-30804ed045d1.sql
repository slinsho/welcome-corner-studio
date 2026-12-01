-- Schedule the expire-promotions function to run every hour
SELECT cron.schedule(
  'expire-promotions-hourly',
  '0 * * * *',
  $$
  SELECT
    net.http_post(
      url:='https://xhymbtongozyfnrxrgzk.supabase.co/functions/v1/expire-promotions',
      headers:=jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhoeW1idG9uZ296eWZucnhyZ3prIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY2NjI1MzMsImV4cCI6MjA3MjIzODUzM30.PH2EJDo6xs8mh2PbDazS48qozUvWCyGfuoz0w0iGNdM'
      ),
      body:='{"triggered_by": "cron"}'::jsonb
    ) as request_id;
  $$
);