import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { hashToken } from "@/lib/registration";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONSENT_VERSION = "2026-11-28-anthropic-studio-v3";

const RELATIONSHIPS = new Set(["genitore", "tutore", "affidatario"]);

function errorJson(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

function normalizeName(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("it-IT");
}

export async function POST(request: NextRequest) {
  if (process.env.VERCEL_ENV !== "production") {
    return errorJson("Le decisioni genitoriali sono abilitate soltanto nel sito pubblico di produzione. Nessuna autorizzazione viene registrata in questo ambiente.", 409);
  }
  let body: { token?: unknown; action?: unknown; guardianName?: unknown; guardianRelationship?: unknown; accepted?: unknown };
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return errorJson("Richiesta non valida.", 400);
    body = parsed;
  } catch {
    return errorJson("Richiesta non valida.", 400);
  }

  const token = typeof body.token === "string" ? body.token.trim() : "";
  const action = typeof body.action === "string" ? body.action : "";
  const guardianName = typeof body.guardianName === "string"
    ? body.guardianName.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 100)
    : "";
  const guardianRelationship = typeof body.guardianRelationship === "string"
    ? body.guardianRelationship.trim().toLowerCase()
    : "";

  if (!/^[a-f0-9]{64}$/i.test(token)) return errorJson("Il collegamento non è valido o è scaduto.", 400);
  if (!["grant", "decline"].includes(action)) return errorJson("Azione non riconosciuta.", 400);
  if (action === "grant") {
    if (body.accepted !== true) return errorJson("Per autorizzare devi selezionare la casella di consenso.", 400);
    if (guardianName.length < 2) return errorJson("Conferma il nome e cognome del genitore o tutore.", 400);
    if (!RELATIONSHIPS.has(guardianRelationship)) return errorJson("Seleziona il rapporto con lo studente.", 400);
  }

  try {
    const admin = createSupabaseAdmin();
    const now = new Date();
    const { data: invitation, error: invitationError } = await admin
      .from("study_ai_consent_events")
      .select("id,consent_request_id,user_id,consent_version,parental_consent_request_id,token_expires_at,created_at")
      .eq("event_type", "guardian_invitation_sent")
      .eq("token_hash", hashToken(token))
      .maybeSingle();

    if (invitationError) {
      console.error("[Studio AI guardian consent] Invitation lookup failed", invitationError.code);
      return errorJson("Non è stato possibile verificare il collegamento. Riprova.", 503);
    }
    if (!invitation || !invitation.parental_consent_request_id || !invitation.token_expires_at ||
      new Date(invitation.token_expires_at).getTime() <= now.getTime() ||
      invitation.consent_version !== CONSENT_VERSION) {
      return errorJson("Il collegamento non è valido o è scaduto. Richiedi un nuovo invito allo studente.", 410);
    }

    const { data: existingEvents, error: eventsError } = await admin
      .from("study_ai_consent_events")
      .select("event_type")
      .eq("consent_request_id", invitation.consent_request_id)
      .eq("user_id", invitation.user_id);

    if (eventsError) {
      console.error("[Studio AI guardian consent] Event lookup failed", eventsError.code);
      return errorJson("Non è stato possibile verificare lo stato della richiesta.", 503);
    }

    const existingDecision = (existingEvents ?? []).find((event) =>
      ["consent_granted", "guardian_declined", "guardian_invitation_expired"].includes(event.event_type)
    );
    if (existingDecision) {
      return NextResponse.json({
        status: existingDecision.event_type === "consent_granted" ? "granted" :
          existingDecision.event_type === "guardian_declined" ? "declined" : "expired",
        message: "Questa richiesta è già stata elaborata.",
      }, { headers: { "Cache-Control": "no-store" } });
    }

    const { data: parentRequest, error: parentError } = await admin
      .from("parental_consent_requests")
      .select("id,guardian_email,guardian_name,guardian_relationship,guardian_declaration_accepted,approved_at,status,auth_user_id")
      .eq("id", invitation.parental_consent_request_id)
      .eq("auth_user_id", invitation.user_id)
      .maybeSingle();

    if (parentError) {
      console.error("[Studio AI guardian consent] Parent request lookup failed", parentError.code);
      return errorJson("Non è stato possibile verificare l'autorizzazione genitoriale originaria.", 503);
    }
    if (
      !parentRequest ||
      parentRequest.guardian_declaration_accepted !== true ||
      !parentRequest.approved_at ||
      !["approved", "invite_sent", "invite_failed"].includes(parentRequest.status)
    ) {
      return errorJson("Non risulta una precedente autorizzazione genitoriale verificata per questo account.", 403);
    }

    if (action === "grant" && (
      normalizeName(guardianName) !== normalizeName(parentRequest.guardian_name ?? "") ||
      guardianRelationship !== parentRequest.guardian_relationship
    )) {
      return errorJson("I dati non corrispondono a quelli dichiarati durante la registrazione. Contatta il supporto per verificare la richiesta.", 403);
    }

    const { error: insertError } = await admin.from("study_ai_consent_events").insert({
      consent_request_id: invitation.consent_request_id,
      user_id: invitation.user_id,
      consent_version: invitation.consent_version,
      event_type: action === "grant" ? "consent_granted" : "guardian_declined",
      actor_type: "parent_guardian",
      parental_consent_request_id: invitation.parental_consent_request_id,
      verified_at: now.toISOString(),
    });

    if (insertError) {
      if (insertError.code === "23505") {
        return errorJson("Questa richiesta è stata già autorizzata o rifiutata. Aggiorna la pagina per vedere lo stato aggiornato.", 409);
      }
      console.error("[Studio AI guardian consent] Decision insert failed", insertError.code);
      return errorJson("Non è stato possibile registrare la decisione. Aggiorna la pagina e riprova.", 503);
    }

    return NextResponse.json({
      status: action === "grant" ? "granted" : "declined",
      message: action === "grant"
        ? "Autorizzazione registrata. L'assistente AI sarà disponibile allo studente solo quando il servizio sarà attivato dal gestore."
        : "Richiesta rifiutata. L'assistente AI non sarà attivato per questo account.",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[Studio AI guardian consent] Request failed", error instanceof Error ? error.message : "unknown");
    return errorJson("Servizio di autorizzazione momentaneamente non disponibile.", 503);
  }
}
