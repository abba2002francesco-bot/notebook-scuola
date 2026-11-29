import { NextRequest, NextResponse } from "next/server";
import { getSupabaseUserIdFromRequest } from "@/lib/notebooklm-google";
import { STUDY_API_CHAT_URL, STUDY_SUPABASE_PUBLISHABLE_KEY } from "@/lib/study-api";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import {
  createOpaqueToken,
  escapeHtml,
  getPublicSiteUrl,
  hashToken,
  sendTransactionalEmail,
} from "@/lib/registration";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONSENT_VERSION = "2026-11-28-anthropic-studio-v4";
const GUARDIAN_LINK_TTL_HOURS = 48;

type RegistrationContext = {
  eligibility: "age_14_plus" | "parental_consent" | "unverified";
  parentalRequestId: string | null;
  guardianEmail: string | null;
  guardianName: string | null;
  guardianRelationship: string | null;
};

function errorJson(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

async function getAccountContext(admin: ReturnType<typeof createSupabaseAdmin>, userId: string): Promise<RegistrationContext> {
  const { data: ticket, error } = await admin
    .from("registration_authorizations")
    .select("authorization_type,parental_consent_request_id")
    .eq("consumed_by_auth_user_id", userId)
    .not("consumed_at", "is", null)
    .is("revoked_at", null)
    .order("consumed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error("REGISTRATION_CONTEXT_LOOKUP_FAILED");
  if (!ticket) {
    const { data: legacyAttestation, error: attestationError } = await admin
      .from("study_ai_legacy_age_attestations")
      .select("user_id")
      .eq("user_id", userId)
      .eq("actor_user_id", userId)
      .eq("age_threshold", "14_plus")
      .maybeSingle();

    if (attestationError) throw new Error("LEGACY_AGE_ATTESTATION_LOOKUP_FAILED");
    if (legacyAttestation) {
      return { eligibility: "age_14_plus", parentalRequestId: null, guardianEmail: null, guardianName: null, guardianRelationship: null };
    }
    return { eligibility: "unverified", parentalRequestId: null, guardianEmail: null, guardianName: null, guardianRelationship: null };
  }

  if (ticket.authorization_type === "age_14_plus") {
    return { eligibility: "age_14_plus", parentalRequestId: null, guardianEmail: null, guardianName: null, guardianRelationship: null };
  }

  if (ticket.authorization_type !== "parental_consent" || !ticket.parental_consent_request_id) {
    return { eligibility: "unverified", parentalRequestId: null, guardianEmail: null, guardianName: null, guardianRelationship: null };
  }

  const { data: parentRequest, error: parentError } = await admin
    .from("parental_consent_requests")
    .select("id,guardian_email,guardian_name,guardian_relationship,status,approved_at,guardian_declaration_accepted,auth_user_id")
    .eq("id", ticket.parental_consent_request_id)
    .eq("auth_user_id", userId)
    .maybeSingle();

  if (parentError) throw new Error("PARENTAL_CONTEXT_LOOKUP_FAILED");
  if (
    !parentRequest ||
    parentRequest.guardian_declaration_accepted !== true ||
    !parentRequest.approved_at ||
    !["approved", "invite_sent", "invite_failed"].includes(parentRequest.status)
  ) {
    return { eligibility: "unverified", parentalRequestId: null, guardianEmail: null, guardianName: null, guardianRelationship: null };
  }

  return {
    eligibility: "parental_consent",
    parentalRequestId: parentRequest.id,
    guardianEmail: parentRequest.guardian_email,
    guardianName: parentRequest.guardian_name,
    guardianRelationship: parentRequest.guardian_relationship,
  };
}

async function createLegacyAgeAttestation(
  admin: ReturnType<typeof createSupabaseAdmin>,
  userId: string,
) {
  const cutoff = Date.parse("2026-11-28T00:00:00.000Z");
  const { data: authResult, error: authError } = await admin.auth.admin.getUserById(userId);
  if (authError || !authResult.user || Date.parse(authResult.user.created_at) >= cutoff) {
    return { ok: false as const, message: "Questa procedura è disponibile soltanto per account creati prima del nuovo sistema di registrazione." };
  }

  const { data: priorTicket, error: ticketError } = await admin
    .from("registration_authorizations")
    .select("id")
    .eq("consumed_by_auth_user_id", userId)
    .limit(1)
    .maybeSingle();
  if (ticketError) throw new Error("LEGACY_REGISTRATION_LOOKUP_FAILED");
  if (priorTicket) {
    return { ok: false as const, message: "Il percorso di registrazione di questo account deve essere verificato con la procedura originale." };
  }

  const { data: parentRequest, error: parentError } = await admin
    .from("parental_consent_requests")
    .select("id")
    .eq("auth_user_id", userId)
    .limit(1)
    .maybeSingle();
  if (parentError) throw new Error("LEGACY_PARENTAL_LOOKUP_FAILED");
  if (parentRequest) {
    return { ok: false as const, message: "Questo account è collegato a una richiesta genitoriale e non può utilizzare la dichiarazione per account legacy." };
  }

  const { data: existing, error: existingError } = await admin
    .from("study_ai_legacy_age_attestations")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (existingError) throw new Error("LEGACY_AGE_ATTESTATION_LOOKUP_FAILED");
  if (existing) return { ok: true as const };

  const { error: insertError } = await admin.from("study_ai_legacy_age_attestations").insert({
    user_id: userId,
    actor_user_id: userId,
    age_threshold: "14_plus",
    attestation_version: "2026-11-28-legacy-age-v1",
  });
  if (insertError) {
    if (insertError.code === "23505") return { ok: true as const };
    console.error("[Studio AI consent] Could not store legacy age attestation", insertError.code);
    throw new Error("LEGACY_AGE_ATTESTATION_INSERT_FAILED");
  }
  return { ok: true as const };
}

async function getEvents(admin: ReturnType<typeof createSupabaseAdmin>, userId: string) {
  const { data, error } = await admin
    .from("study_ai_consent_events")
    .select("consent_request_id,consent_version,event_type,actor_type,created_at,token_expires_at,parental_consent_request_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error("AI_CONSENT_EVENTS_LOOKUP_FAILED");
  return data ?? [];
}

function activeGrant(
  events: Awaited<ReturnType<typeof getEvents>>,
  eligibility: RegistrationContext["eligibility"],
  parentalRequestId: string | null,
) {
  const expectedActor = eligibility === "parental_consent" ? "parent_guardian" : "account_holder";
  const grants = events.filter((event) =>
    event.event_type === "consent_granted" &&
    event.consent_version === CONSENT_VERSION &&
    event.actor_type === expectedActor &&
    (eligibility !== "parental_consent" || event.parental_consent_request_id === parentalRequestId)
  );

  return grants.find((grant) => !events.some((event) =>
    event.event_type === "consent_withdrawn" &&
    event.consent_request_id === grant.consent_request_id &&
    Date.parse(event.created_at) >= Date.parse(grant.created_at)
  )) ?? null;
}

function hasActiveGuardianInvitation(
  events: Awaited<ReturnType<typeof getEvents>>,
  parentalRequestId: string | null,
) {
  if (!parentalRequestId) return false;
  const now = Date.now();
  return events.some((invite) =>
    invite.event_type === "guardian_invitation_sent" &&
    invite.consent_version === CONSENT_VERSION &&
    invite.token_expires_at &&
    Date.parse(invite.token_expires_at) > now &&
    !events.some((response) =>
      response.consent_request_id === invite.consent_request_id &&
      ["consent_granted", "guardian_declined", "guardian_invitation_expired"].includes(response.event_type)
    )
  );
}

export async function POST(request: NextRequest) {
  const userId = await getSupabaseUserIdFromRequest(request);
  if (!userId) return errorJson("Accedi nuovamente a Notebook Scuola.", 401);

  if (process.env.VERCEL_ENV === "preview") {
    const authorization = request.headers.get("authorization") || "";
    if (!STUDY_API_CHAT_URL || !STUDY_SUPABASE_PUBLISHABLE_KEY || !/^Bearer\s+.+$/i.test(authorization)) {
      return errorJson("Configurazione Preview non disponibile. Nessun consenso è stato registrato.", 503);
    }
    try {
      const body = await request.json();
      const response = await fetch(STUDY_API_CHAT_URL + "/consent", {
        method: "POST",
        headers: {
          apikey: STUDY_SUPABASE_PUBLISHABLE_KEY,
          Authorization: authorization,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
      });
      const result = await response.json().catch(() => ({ error: "Risposta non valida dal servizio Preview." }));
      return NextResponse.json(result, { status: response.status, headers: { "Cache-Control": "no-store" } });
    } catch {
      return errorJson("Il servizio di consenso di test non è momentaneamente disponibile.", 503);
    }
  }

  if (process.env.VERCEL_ENV !== "production") {
    return errorJson("Le registrazioni e le revoche dei consensi sono abilitate soltanto nel sito pubblico di produzione. Nessun consenso viene salvato in questo ambiente.", 409);
  }

  let body: { action?: unknown; accepted?: unknown };
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return errorJson("Richiesta non valida.", 400);
    body = parsed;
  } catch {
    return errorJson("Richiesta non valida.", 400);
  }

  const action = typeof body.action === "string" ? body.action : "";
  const admin = createSupabaseAdmin();

  if (action === "attest_legacy_age") {
    if (body.accepted !== true) return errorJson("Per proseguire devi confermare la dichiarazione di età.", 400);
    try {
      const attestation = await createLegacyAgeAttestation(admin, userId);
      if (!attestation.ok) return errorJson(attestation.message, 403);
      return NextResponse.json(
        { status: "age_attested", message: "Dichiarazione registrata. È ancora necessario esprimere separatamente, se lo desideri, il consenso facoltativo per l'assistente AI." },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (error) {
      console.error("[Studio AI consent] Legacy age attestation failed", error instanceof Error ? error.message : "unknown");
      return errorJson("Non è stato possibile registrare la dichiarazione. Riprova.", 503);
    }
  }

  try {
    const context = await getAccountContext(admin, userId);
    if (context.eligibility === "unverified") {
      return errorJson("Non riusciamo a verificare il percorso di registrazione del tuo account. Per motivi di tutela dei minori, l'assistente AI non può essere attivato automaticamente: contatta il supporto.", 403);
    }

    const events = await getEvents(admin, userId);
    const grant = activeGrant(events, context.eligibility, context.parentalRequestId);

    if (action === "grant") {
      if (context.eligibility !== "age_14_plus") {
        return errorJson("Per questo account il consenso deve essere espresso dal genitore o tutore tramite il collegamento inviato alla sua email.", 403);
      }
      if (body.accepted !== true) return errorJson("Per proseguire devi selezionare la casella di consenso.", 400);
      if (grant) return NextResponse.json({ status: "granted", message: "Il consenso AI risulta già registrato." }, { headers: { "Cache-Control": "no-store" } });

      const requestId = crypto.randomUUID();
      const { error } = await admin.from("study_ai_consent_events").insert({
        consent_request_id: requestId,
        user_id: userId,
        consent_version: CONSENT_VERSION,
        event_type: "consent_granted",
        actor_type: "account_holder",
        actor_user_id: userId,
      });
      if (error) {
        console.error("[Studio AI consent] Could not store account-holder consent", error.code);
        return errorJson("Non è stato possibile registrare il consenso. Riprova.", 503);
      }
      return NextResponse.json({ status: "granted", message: "Consenso registrato. L'assistente si attiverà solo quando il servizio sarà abilitato dal gestore." }, { headers: { "Cache-Control": "no-store" } });
    }

    if (action === "withdraw") {
      if (!grant) return NextResponse.json({ status: "not_granted", message: "Non risulta un consenso AI attivo." }, { headers: { "Cache-Control": "no-store" } });
      const { error } = await admin.from("study_ai_consent_events").insert({
        consent_request_id: grant.consent_request_id,
        user_id: userId,
        consent_version: grant.consent_version || CONSENT_VERSION,
        event_type: "consent_withdrawn",
        actor_type: "account_holder",
        actor_user_id: userId,
      });
      if (error) {
        console.error("[Studio AI consent] Could not store withdrawal", error.code);
        return errorJson("Non è stato possibile registrare la revoca. Riprova.", 503);
      }
      return NextResponse.json({ status: "withdrawn", message: "Consenso revocato. L'assistente AI non potrà più inviare richieste al provider per questo account." }, { headers: { "Cache-Control": "no-store" } });
    }

    if (action === "request_parent") {
      if (context.eligibility !== "parental_consent" || !context.parentalRequestId || !context.guardianEmail) {
        return errorJson("Non è disponibile una richiesta genitoriale verificata per questo account.", 403);
      }
      if (grant) return NextResponse.json({ status: "granted", message: "Il consenso del genitore risulta già registrato." }, { headers: { "Cache-Control": "no-store" } });
      if (hasActiveGuardianInvitation(events, context.parentalRequestId)) {
        return NextResponse.json({ status: "parent_pending", message: "La richiesta è già stata inviata al genitore o tutore. Controlla la sua casella email." }, { headers: { "Cache-Control": "no-store" } });
      }

      const token = createOpaqueToken();
      const requestId = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + GUARDIAN_LINK_TTL_HOURS * 60 * 60 * 1000).toISOString();
      const { error: saveError } = await admin.from("study_ai_consent_events").insert({
        consent_request_id: requestId,
        user_id: userId,
        consent_version: CONSENT_VERSION,
        event_type: "guardian_invitation_sent",
        actor_type: "system",
        parental_consent_request_id: context.parentalRequestId,
        token_hash: hashToken(token),
        token_expires_at: expiresAt,
      });

      if (saveError) {
        console.error("[Studio AI consent] Could not save guardian invitation", saveError.code);
        return errorJson("Non è stato possibile preparare la richiesta al genitore. Riprova.", 503);
      }

      const consentUrl = new URL("/studio/consenso-ai-genitore", getPublicSiteUrl());
      consentUrl.hash = new URLSearchParams({ token }).toString();
      const safeUrl = escapeHtml(consentUrl.toString());
      const expiryLabel = new Date(expiresAt).toLocaleString("it-IT", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Rome" });

      try {
        await sendTransactionalEmail({
          to: context.guardianEmail,
          subject: "Autorizzazione specifica per l'assistente AI di Notebook Scuola",
          idempotencyKey: "study-ai-parent-consent-" + requestId,
          text: [
            "Un account studente associato al tuo precedente consenso per Notebook Scuola richiede ora un'autorizzazione separata per l'assistente AI Studio.",
            "La funzione usa Anthropic tramite Claude API e modello Claude Haiku 5.5. Le richieste sono configurate per l'inferenza su infrastruttura negli Stati Uniti. La Workspace Geo, che regola la localizzazione dei dati conservati a riposo, è una impostazione separata da verificare nella Console Anthropic prima dell'attivazione; non è garantita una localizzazione esclusivamente europea.",
            "La domanda viene controllata automaticamente prima della generazione e la bozza della risposta viene controllata prima di essere mostrata. Possono essere trasmessi ad Anthropic la domanda, fino a 6 brevi estratti pertinenti, i nomi dei file e i riferimenti alle pagine, e fino a 4 messaggi precedenti. Non viene inviato il file originale completo.",
            "Secondo la policy commerciale Anthropic, gli input e gli output inviati tramite API vengono normalmente eliminati dal backend entro 30 giorni dal ricevimento o dalla generazione. Se i sistemi automatici Trust & Safety segnalano una possibile violazione della Usage Policy, gli input e gli output possono essere conservati fino a 2 anni e i punteggi di classificazione Trust & Safety fino a 7 anni; si applicano inoltre le eccezioni per obblighi di legge e applicazione della Usage Policy. Notebook Scuola non dispone di un accordo ZDR.",
            "Le fonti caricate, i testi estratti e la cronologia restano inoltre memorizzati nel database privato di Notebook Scuola fino alla loro cancellazione secondo l'informativa.",
            "Leggi l'informativa privacy e decidi se autorizzare: " + consentUrl.toString(),
            "Il collegamento scade il " + expiryLabel + ". Se non desideri autorizzare, puoi scegliere di rifiutare la richiesta.",
          ].join("\n\n"),
          html: `
            <div style="font-family:Arial,sans-serif;line-height:1.6;color:#20242a;max-width:620px">
              <h2>Richiesta di autorizzazione AI</h2>
              <p>Un account studente associato al tuo precedente consenso per Notebook Scuola richiede ora un'autorizzazione <strong>separata</strong> per l'assistente AI Studio.</p>
              <p>Il servizio usa Anthropic tramite Claude API e modello Claude Haiku 5.5. Le richieste sono configurate per l'inferenza su infrastruttura negli Stati Uniti. Anthropic documenta attualmente solo Workspace Geo US, che determina anche dove vengono archiviati i dati a riposo. I dati elaborati tramite il workspace API vanno quindi considerati trasferiti e conservati negli Stati Uniti; non è garantita una localizzazione esclusivamente europea.</p>
              <p>La domanda viene controllata automaticamente prima della generazione e la bozza della risposta viene controllata prima di essere mostrata. Possono essere trasmessi ad Anthropic la domanda, fino a 6 brevi estratti pertinenti dei documenti caricati, i nomi dei file, i riferimenti alle pagine e fino a 4 messaggi precedenti. Il file originale completo non viene inviato.</p>
              <p>Secondo la policy commerciale Anthropic, gli input e gli output inviati tramite API vengono normalmente eliminati dal backend entro 30 giorni dal ricevimento o dalla generazione. Se i sistemi automatici Trust & Safety segnalano una possibile violazione della Usage Policy, gli input e gli output possono essere conservati fino a 2 anni e i punteggi di classificazione Trust & Safety fino a 7 anni; si applicano inoltre le eccezioni per obblighi di legge e applicazione della Usage Policy. Notebook Scuola non dispone di un accordo ZDR.</p>
              <p>I documenti caricati, il testo estratto, gli appunti e la cronologia sono conservati nel database privato di Notebook Scuola. L'informativa descrive finalità, fornitori, trasferimenti e diritti.</p>
              <p><a href="${safeUrl}" style="display:inline-block;padding:12px 18px;background:#1f2937;color:#fff;text-decoration:none;border-radius:8px">Leggi e decidi</a></p>
              <p>Il collegamento scade il ${escapeHtml(expiryLabel)}. Puoi autorizzare oppure rifiutare la richiesta.</p>
              <p style="font-size:12px;color:#666">Notebook Scuola · <a href="https://notebookscuola.it/privacy">Informativa privacy</a></p>
            </div>
          `,
        });
      } catch (emailError) {
        await admin.from("study_ai_consent_events").insert({
          consent_request_id: requestId,
          user_id: userId,
          consent_version: CONSENT_VERSION,
          event_type: "guardian_invitation_expired",
          actor_type: "system",
          parental_consent_request_id: context.parentalRequestId,
        });
        console.error("[Studio AI consent] Guardian email failed", emailError instanceof Error ? emailError.message : "unknown");
        return errorJson("La richiesta non è stata inviata. Verifica il servizio email e riprova.", 503);
      }

      return NextResponse.json({ status: "parent_pending", message: "Richiesta inviata all'indirizzo email del genitore o tutore già verificato durante la registrazione." }, { headers: { "Cache-Control": "no-store" } });
    }

    return errorJson("Azione non riconosciuta.", 400);
  } catch (error) {
    console.error("[Studio AI consent] Request failed", error instanceof Error ? error.message : "unknown");
    return errorJson("Non è stato possibile gestire il consenso AI. Riprova più tardi.", 503);
  }
}
