-- Apply once as project owner. Requires the existing fire_safety_demo_admins allowlist.
-- Store this project's public legacy anon JWT in Vault as fire_safety_proposal_anon.
-- No mail provider key or service role key belongs in this script or the browser.
create extension if not exists pg_net with schema extensions;

create table public.fire_safety_proposal_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  company_name text not null check (char_length(btrim(company_name)) between 1 and 120),
  contact_name text not null check (char_length(btrim(contact_name)) between 1 and 80),
  email text not null check (email = lower(btrim(email)) and char_length(email) between 5 and 254),
  consent_granted boolean not null check (consent_granted is true),
  consent_version text not null check (consent_version = 'proposal-v1'),
  source_path text not null check (source_path in ('/', '/fire-safety-ai')),
  delivery_status text not null default 'pending' check (delivery_status in ('pending','sending','sent','failed')),
  sent_at timestamptz,
  provider_id text,
  -- Internal fields are never returned to the browser or the admin list.
  ip_hash text check (length(ip_hash) = 64),
  job_token uuid not null unique default gen_random_uuid(),
  attempts int not null default 0,
  first_attempt_at timestamptz,
  next_attempt_at timestamptz not null default (now() + interval '5 minutes'),
  constraint sent_requires_receipt check ((delivery_status = 'sent') = (sent_at is not null and provider_id is not null))
);
create index fire_proposal_recent on public.fire_safety_proposal_requests (created_at desc);

alter table public.fire_safety_proposal_requests enable row level security;
revoke all on public.fire_safety_proposal_requests from public, anon, authenticated;
grant select (id, created_at, company_name, contact_name, email, source_path, delivery_status, sent_at)
  on public.fire_safety_proposal_requests to authenticated;
grant delete on public.fire_safety_proposal_requests to authenticated;
grant select, insert, update on public.fire_safety_proposal_requests to service_role;
create policy proposal_allowlist_read on public.fire_safety_proposal_requests
  for select to authenticated using (exists (
    select 1 from public.fire_safety_demo_admins where user_id = (select auth.uid())
  ));
create policy proposal_allowlist_delete on public.fire_safety_proposal_requests
  for delete to authenticated using (exists (
    select 1 from public.fire_safety_demo_admins where user_id = (select auth.uid())
  ));

-- Serialize the small rate-limit window and insert in the same transaction.
create function public.request_fire_proposal(p_company text, p_name text, p_email text, p_path text, p_hash text)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare token uuid;
begin
  perform pg_advisory_xact_lock(17842101);
  if (select count(*) >= 80
      or count(*) filter (where email = p_email) >= 3
      or count(*) filter (where email = p_email and created_at > now() - interval '10 minutes') > 0
      or count(*) filter (where ip_hash = p_hash and created_at > now() - interval '1 hour') >= 10
    from public.fire_safety_proposal_requests where created_at > now() - interval '1 day')
  then return null; end if;
  insert into public.fire_safety_proposal_requests
    (company_name, contact_name, email, source_path, ip_hash, consent_granted, consent_version)
  values (p_company, p_name, p_email, p_path, p_hash, true, 'proposal-v1')
  returning job_token into token;
  return token;
end;
$$;
revoke all on function public.request_fire_proposal(text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.request_fire_proposal(text,text,text,text,text) to service_role;

-- Each accepted attempt holds a short lease. The email idempotency key is
-- constant across retries. Stop before the provider's 24-hour deduplication expires.
create function public.claim_fire_proposal(p_token uuid)
returns table(id uuid, email text, attempts int) language sql security invoker set search_path = '' as $$
  update public.fire_safety_proposal_requests as r
     set delivery_status = 'sending', attempts = r.attempts + 1,
         first_attempt_at = coalesce(r.first_attempt_at, now()),
         next_attempt_at = now() + interval '5 minutes'
   where r.job_token = p_token
     and r.delivery_status in ('pending','sending')
     and (r.attempts = 0 or r.next_attempt_at <= now())
     and (r.first_attempt_at is null or r.first_attempt_at > now() - interval '23 hours')
     and r.attempts < 6
  returning r.id, r.email, r.attempts;
$$;
revoke all on function public.claim_fire_proposal(uuid) from public, anon, authenticated;
grant execute on function public.claim_fire_proposal(uuid) to service_role;

-- Store only the private, fixed attachment. No Storage policy grants browser access.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fire-safety-proposals', 'fire-safety-proposals', false, 8388608, array['application/pdf']);

-- Cron sends only opaque one-purpose tokens. No applicant details in URLs or logs.
-- The queue stays idle when empty. Avoid duplicate jobs while credentials are being set up.
select cron.schedule('fire-safety-proposal-delivery', '*/5 * * * *', $job$
  update public.fire_safety_proposal_requests set delivery_status = 'failed'
    where delivery_status in ('sending','pending') and next_attempt_at <= now()
      and (attempts >= 6 or first_attempt_at <= now() - interval '23 hours' or created_at <= now() - interval '7 days');
  with due as (
    select job_token from public.fire_safety_proposal_requests
    where delivery_status in ('pending','sending') and next_attempt_at <= now()
    order by next_attempt_at limit 1 for update skip locked
  )
  select net.http_post(
    url := 'https://injrbniytgtubemniaps.supabase.co/functions/v1/fire-safety-proposal',
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || s.decrypted_secret),
    body := jsonb_build_object('job', due.job_token), timeout_milliseconds := 30000
  ) from due cross join vault.decrypted_secrets s where s.name = 'fire_safety_proposal_anon';
$job$);

select cron.schedule('fire-safety-proposal-retention', '28 * * * *', $job$
  update public.fire_safety_proposal_requests set ip_hash = null
    where ip_hash is not null and created_at < now() - interval '1 hour';
  delete from public.fire_safety_proposal_requests where created_at <= now() - interval '89 days';
$job$);
notify pgrst, 'reload schema';
