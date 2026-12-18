-- Install after fire_safety_proposal_requests.sql. Old clients keep using Korean.
alter table public.fire_safety_proposal_requests
  add column locale text not null default 'ko'
  check (locale in ('ko', 'en', 'de', 'fr', 'ja', 'zh-Hant', 'ar', 'nb', 'da', 'nl', 'sv', 'fi', 'it', 'he', 'es', 'is', 'pt'));
grant select(locale) on public.fire_safety_proposal_requests to authenticated;

-- Reuse the same limits across languages. The token and locale commit together.
create function public.request_localized_fire_proposal(
  p_company text, p_name text, p_email text, p_path text, p_hash text, p_locale text
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare token uuid;
begin
  token := public.request_fire_proposal(p_company, p_name, p_email, p_path, p_hash);
  if token is not null then
    update public.fire_safety_proposal_requests set locale = p_locale where job_token = token;
  end if;
  return token;
end;
$$;
revoke all on function public.request_localized_fire_proposal(text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.request_localized_fire_proposal(text,text,text,text,text,text) to service_role;

-- The worker always reads the stored language, including after a scheduled retry.
create function public.claim_localized_fire_proposal(p_token uuid)
returns table(id uuid,email text,attempts int,locale text)
language sql security invoker set search_path = '' as $$
  select job.id, job.email, job.attempts, lead.locale
  from public.claim_fire_proposal(p_token) job
  join public.fire_safety_proposal_requests lead on lead.id = job.id;
$$;
revoke all on function public.claim_localized_fire_proposal(uuid) from public,anon,authenticated;
grant execute on function public.claim_localized_fire_proposal(uuid) to service_role;
notify pgrst, 'reload schema';
