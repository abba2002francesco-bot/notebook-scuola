create table if not exists public.study_safety_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  workspace_id uuid references public.study_workspaces(id) on delete set null,
  event_type text not null check (event_type in (
    'input_blocked',
    'output_blocked',
    'urgent_support',
    'moderation_failed',
    'user_reported'
  )),
  category text not null check (char_length(category) between 1 and 80),
  reported_message_id uuid,
  created_at timestamptz not null default now()
);

comment on table public.study_safety_events is
  'Eventi tecnici di sicurezza Studio. Non conserva prompt, estratti dei documenti o risposte generate.';

create index if not exists study_safety_events_created_at_idx
  on public.study_safety_events (created_at desc);

create index if not exists study_safety_events_user_created_idx
  on public.study_safety_events (user_id, created_at desc);

alter table public.study_safety_events enable row level security;

revoke all on table public.study_safety_events from public, anon, authenticated;
grant select, insert on table public.study_safety_events to service_role;
