-- Email the business on every new inquiry, reservation and seller submission,
-- with the email saying where it came from.
--
-- Uses pg_net directly, so it does not need Database Webhooks enabled.
--
-- Before running this:
--   1. Deploy the Edge Function:   npx supabase functions deploy notify-inquiry
--   2. Set its secrets (RESEND_API_KEY, WEBHOOK_SECRET, NOTIFY_TO, NOTIFY_FROM, SITE_URL)
--   3. Replace YOUR_SECRET below with the SAME WEBHOOK_SECRET (appears once).
--
-- Then run this once in the Supabase SQL Editor (safe to re-run).

create extension if not exists pg_net with schema extensions;

create or replace function public.notify_business_email()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  begin
    perform net.http_post(
      url := 'https://cncbkomkqtifuxdgkhuw.supabase.co/functions/v1/notify-inquiry',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-webhook-secret', 'b2ed3916617dcc3d308302420fd6974f916ae038dc824f92e71a5ddc9d80c72a'
      ),
      body := jsonb_build_object(
        'type', 'INSERT',
        'table', TG_TABLE_NAME,
        'record', to_jsonb(NEW)
      ),
      timeout_milliseconds := 5000
    );
  exception when others then
    -- never block a customer's message because the email failed
    raise warning 'notify_business_email failed: %', sqlerrm;
  end;
  return new;
end;
$$;

drop trigger if exists notify_inquiry_email on public.inquiries;
create trigger notify_inquiry_email
  after insert on public.inquiries
  for each row execute function public.notify_business_email();

drop trigger if exists notify_reservation_email on public.reservations;
create trigger notify_reservation_email
  after insert on public.reservations
  for each row execute function public.notify_business_email();

-- Only seller submissions (pending review) email you; admin-added cars do not.
drop trigger if exists notify_seller_submission_email on public.cars;
create trigger notify_seller_submission_email
  after insert on public.cars
  for each row
  when (new.review_status = 'pending' and new.seller_id is not null)
  execute function public.notify_business_email();