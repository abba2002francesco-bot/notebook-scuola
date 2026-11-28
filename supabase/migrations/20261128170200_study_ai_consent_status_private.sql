create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.study_ai_consent_status_internal()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_authorization_type text;
  v_parental_request_id uuid;
  v_parental_valid boolean := false;
  v_grant record;
  v_pending boolean := false;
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
    return jsonb_build_object('eligibility', 'unverified', 'consent_status', 'unverified', 'can_self_consent', false);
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
        'can_self_consent', false
      );
    end if;

    return jsonb_build_object('eligibility', 'age_14_plus', 'consent_status', 'not_granted', 'can_self_consent', true);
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
      return jsonb_build_object('eligibility', 'unverified', 'consent_status', 'unverified', 'can_self_consent', false);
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
        'can_self_consent', false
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
      'can_self_consent', false
    );
  end if;

  return jsonb_build_object('eligibility', 'unverified', 'consent_status', 'unverified', 'can_self_consent', false);
end;
$$;

revoke all on function private.study_ai_consent_status_internal() from public, anon;
grant execute on function private.study_ai_consent_status_internal() to authenticated;

create or replace function public.study_ai_consent_status()
returns jsonb
language sql
stable
security invoker
set search_path = pg_catalog, public, auth, private
as $$
  select private.study_ai_consent_status_internal();
$$;

comment on function public.study_ai_consent_status() is
  'Restituisce esclusivamente lo stato del consenso AI dell’utente autenticato. La logica privilegiata rimane nello schema non esposto private.';

revoke all on function public.study_ai_consent_status() from public, anon;
grant execute on function public.study_ai_consent_status() to authenticated;
