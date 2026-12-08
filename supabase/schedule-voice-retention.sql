create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule(jobid)
from cron.job
where jobname = 'purge-expired-voice-messages';

select cron.schedule(
  'purge-expired-voice-messages',
  '*/10 * * * *',
  $cron$
    select net.http_post(
      url := rtrim((select decrypted_secret from vault.decrypted_secrets where name = 'supabase_url'), '/')
        || '/functions/v1/purge-expired-voice-messages',
      headers := jsonb_build_object(
        'Authorization', 'Bearer ' || (
          select decrypted_secret from vault.decrypted_secrets where name = 'supabase_service_role_key'
        ),
        'Content-Type', 'application/json'
      ),
      body := '{}'::jsonb
    );
  $cron$
);
