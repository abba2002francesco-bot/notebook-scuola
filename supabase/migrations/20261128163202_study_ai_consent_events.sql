create table public.study_ai_consent_events (
  id uuid primary key default gen_random_uuid(),
  consent_request_id uuid not null default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_version text not null
    check (char_length(consent_version) between 1 and 40),
  event_type text not null
    check (event_type in (
      'consent_granted',
      'consent_withdrawn',
      'guardian_invitation_sent',
      'guardian_declined',
      'guardian_invitation_expired'
    )),
  actor_type text not null
    check (actor_type in ('account_holder', 'parent_guardian', 'system')),
  actor_user_id uuid references auth.users(id) on delete set null,
  parental_consent_request_id uuid
    references public.parental_consent_requests(id) on delete restrict,
  token_hash text
    check (token_hash is null or token_hash ~ '^[a-f0-9]{64}$'),
  token_expires_at timestamptz,
  verified_at timestamptz,
  created_at timestamptz not null default now(),

  constraint study_ai_consent_actor_shape check (
    (
      actor_type = 'account_holder'
      and actor_user_id = user_id
      and parental_consent_request_id is null
    )
    or
    (
      actor_type = 'parent_guardian'
      and actor_user_id is null
      and parental_consent_request_id is not null
    )
    or
    (
      actor_type = 'system'
      and actor_user_id is null
      and parental_consent_request_id is not null
    )
  ),

  constraint study_ai_consent_event_payload check (
    (
      event_type = 'guardian_invitation_sent'
      and actor_type = 'system'
      and token_hash is not null
      and token_expires_at is not null
      and verified_at is null
    )
    or
    (
      event_type = 'guardian_invitation_expired'
      and actor_type = 'system'
      and token_hash is null
      and token_expires_at is null
      and verified_at is null
    )
    or
    (
      event_type = 'guardian_declined'
      and actor_type = 'parent_guardian'
      and token_hash is null
      and token_expires_at is null
      and verified_at is not null
    )
    or
    (
      event_type = 'consent_granted'
      and actor_type in ('account_holder', 'parent_guardian')
      and token_hash is null
      and token_expires_at is null
      and (actor_type = 'account_holder' or verified_at is not null)
    )
    or
    (
      event_type = 'consent_withdrawn'
      and actor_type in ('account_holder', 'parent_guardian')
      and token_hash is null
      and token_expires_at is null
      and (actor_type = 'account_holder' or verified_at is not null)
    )
  )
);

comment on table public.study_ai_consent_events is
  'Registro append-only degli eventi di consenso e revoca per l’assistente AI Studio. Accessibile solo dal backend server-side.';

comment on column public.study_ai_consent_events.consent_request_id is
  'Identificativo che raggruppa invito, concessione e successiva revoca dello stesso ciclo di consenso.';

comment on column public.study_ai_consent_events.consent_version is
  'Versione dell’informativa e del testo di consenso presentato al titolare o al genitore.';

comment on column public.study_ai_consent_events.parental_consent_request_id is
  'Riferimento alla richiesta di consenso genitoriale già verificata durante la registrazione.';

comment on column public.study_ai_consent_events.token_hash is
  'Hash SHA-256 del token monouso inviato al genitore; mai il token in chiaro.';

create index study_ai_consent_events_user_created_idx
  on public.study_ai_consent_events (user_id, created_at desc);

create unique index study_ai_consent_events_request_event_uidx
  on public.study_ai_consent_events (consent_request_id, event_type);

create index study_ai_consent_events_token_hash_idx
  on public.study_ai_consent_events (token_hash)
  where token_hash is not null;

alter table public.study_ai_consent_events enable row level security;

revoke all on table public.study_ai_consent_events from public, anon, authenticated;
grant select, insert on table public.study_ai_consent_events to service_role;
