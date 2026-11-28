create table if not exists public.study_ai_preview_test_consents (
  user_id uuid primary key,
  consent_version text not null check (char_length(consent_version) between 1 and 80),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

comment on table public.study_ai_preview_test_consents is
  'Consenso temporaneo esclusivo della Preview, isolato dagli eventi di consenso di produzione. Non valido per il sito pubblico.';

alter table public.study_ai_preview_test_consents enable row level security;

revoke all on table public.study_ai_preview_test_consents from public, anon, authenticated;
grant select, insert, update on table public.study_ai_preview_test_consents to service_role;
