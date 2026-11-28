-- Indici di supporto alle tre foreign key composite segnalate dal linter.
create index if not exists study_messages_conversation_workspace_user_idx
  on public.study_messages (conversation_id, workspace_id, user_id);

create index if not exists study_source_chunks_source_workspace_user_idx
  on public.study_source_chunks (source_id, workspace_id, user_id);

create index if not exists study_source_pages_source_workspace_user_idx
  on public.study_source_pages (source_id, workspace_id, user_id);
