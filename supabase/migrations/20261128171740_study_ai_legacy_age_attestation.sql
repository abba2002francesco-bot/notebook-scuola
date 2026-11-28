create table public.study_ai_legacy_age_attestations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  actor_user_id uuid not null references auth.users(id) on delete cascade,
  age_threshold text not null default '14_plus'
    check (age_threshold = '14_plus'),
  attestation_version text not null
    check (char_length(attestation_version) between 1 and 40),
  attested_at timestamptz not null default now(),
  constraint study_ai_legacy_age_actor_matches_user
    check (actor_user_id = user_id)
);

comment on table public.study_ai_legacy_age_attestations is
  'Dichiarazione esplicita e una tantum del titolare di un account legacy sull’età minima prevista, distinta dal consenso facoltativo AI.';

alter table public.study_ai_legacy_age_attestations enable row level security;
revoke all on table public.study_ai_legacy_age_attestations from public, anon, authenticated;
grant select, insert on table public.study_ai_legacy_age_attestations to service_role;

create or replace function private.study_ai_consent_status_internal()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $function$
declare
  v_user_id uuid := auth.uid();
  v_authorization_type text;
  v_parental_request_id uuid;
  v_parental_valid boolean := false;
  v_grant record;
  v_pending boolean := false;
  v_legacy_attested boolean := false;
  v_account_created_at timestamptz;
begin
  if v_user_id is null then
    return jsonb_build_object('eligibility', 'unverified', 'consent_status', 'unverified', 'can_self_consent', false);
  end if;

  select ra.authorization_type, ra.parental_consent_request_id
    into v_authorization_type, v_parental_request_id
  from public.registration_authorizations ra
  where ra.consumed_by_auth_user_id = v_user_id
    and ra.consumed_at is not null
    and ra.revoked_at is null
  order by ra.consumed_at desc
  limit 1;

  if not found then
    select exists (
      select 1
      from public.study_ai_legacy_age_attestations a
      where a.user_id = v_user_id
        and a.actor_user_id = v_user_id
        and a.age_threshold = '14_plus'
    ) into v_legacy_attested;

    if not v_legacy_attested then
      select u.created_at into v_account_created_at
      from auth.users u
      where u.id = v_user_id;

      if v_account_created_at < timestamptz '2026-11-28 00:00:00+00'
         and not exists (
           select 1 from public.registration_authorizations ra
           where ra.consumed_by_auth_user_id = v_user_id
         )
         and not exists (
           select 1 from public.parental_consent_requests p
           where p.auth_user_id = v_user_id
         )
      then
        return jsonb_build_object(
          'eligibility', 'unverified',
          'consent_status', 'unverified',
          'can_self_consent', false,
          'can_attest_legacy', true
        );
      end if;

      return jsonb_build_object(
        'eligibility', 'unverified',
        'consent_status', 'unverified',
        'can_self_consent', false,
        'can_attest_legacy', false
      );
    end if;

    v_authorization_type := 'age_14_plus';
  end if;

  if v_authorization_type = 'age_14_plus' then
    select e.consent_request_id, e.consent_version into v_grant
    from public.study_ai_consent_events e
    where e.user_id = v_user_id
      and e.actor_type = 'account_holder'
      and e.event_type = 'consent_granted'
      and not exists (
        select 1 from public.study_ai_consent_events w
        where w.user_id = e.user_id
          and w.consent_request_id = e.consent_request_id
          and w.event_type = 'consent_withdrawn'
          and w.created_at >= e.created_at
      )
    order by e.created_at desc
    limit 1;

    if found then
      return jsonb_build_object(
        'eligibility', 'age_14_plus',
        'consent_status', 'granted',
        'consent_request_id', v_grant.consent_request_id,
        'consent_version', v_grant.consent_version,
        'can_self_consent', false,
        'can_attest_legacy', false
      );
    end if;

    return jsonb_build_object(
      'eligibility', 'age_14_plus',
      'consent_status', 'not_granted',
      'can_self_consent', true,
      'can_attest_legacy', false
    );
  end if;

  if v_authorization_type = 'parental_consent' and v_parental_request_id is not null then
    select exists (
      select 1 from public.parental_consent_requests p
      where p.id = v_parental_request_id
        and p.auth_user_id = v_user_id
        and p.guardian_declaration_accepted = true
        and p.approved_at is not null
        and p.status in ('invite_sent', 'invite_failed', 'approved')
    ) into v_parental_valid;

    if not v_parental_valid then
      return jsonb_build_object('eligibility', 'unverified', 'consent_status', 'unverified', 'can_self_consent', false, 'can_attest_legacy', false);
    end if;

    select e.consent_request_id, e.consent_version into v_grant
    from public.study_ai_consent_events e
    where e.user_id = v_user_id
      and e.parental_consent_request_id = v_parental_request_id
      and e.actor_type = 'parent_guardian'
      and e.event_type = 'consent_granted'
      and not exists (
        select 1 from public.study_ai_consent_events w
        where w.user_id = e.user_id
          and w.consent_request_id = e.consent_request_id
          and w.event_type = 'consent_withdrawn'
          and w.created_at >= e.created_at
      )
    order by e.created_at desc
    limit 1;

    if found then
      return jsonb_build_object(
        'eligibility', 'parental_consent',
        'consent_status', 'granted',
        'consent_request_id', v_grant.consent_request_id,
        'consent_version', v_grant.consent_version,
        'can_self_consent', false,
        'can_attest_legacy', false
      );
    end if;

    select exists (
      select 1 from public.study_ai_consent_events i
      where i.user_id = v_user_id
        and i.parental_consent_request_id = v_parental_request_id
        and i.event_type = 'guardian_invitation_sent'
        and i.token_expires_at > now()
        and not exists (
          select 1 from public.study_ai_consent_events r
          where r.user_id = i.user_id
            and r.consent_request_id = i.consent_request_id
            and r.event_type in ('consent_granted', 'guardian_declined', 'guardian_invitation_expired')
        )
    ) into v_pending;

    return jsonb_build_object(
      'eligibility', 'parental_consent',
      'consent_status', case when v_pending then 'parent_pending' else 'parent_needed' end,
      'can_self_consent', false,
      'can_attest_legacy', false
    );
  end if;

  return jsonb_build_object('eligibility', 'unverified', 'consent_status', 'unverified', 'can_self_consent', false, 'can_attest_legacy', false);
end;
$function$;
