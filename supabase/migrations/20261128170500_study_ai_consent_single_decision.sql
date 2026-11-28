create unique index if not exists study_ai_consent_single_decision_uidx
on public.study_ai_consent_events (consent_request_id)
where event_type in ('consent_granted', 'guardian_declined', 'guardian_invitation_expired');

comment on index public.study_ai_consent_single_decision_uidx is
  'Impedisce che lo stesso ciclo di consenso riceva decisioni terminali concorrenti o duplicate.';