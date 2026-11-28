import { NextRequest, NextResponse } from "next/server";
import { getSupabaseUserIdFromRequest } from "@/lib/notebooklm-google";
import { STUDY_SUPABASE_URL, STUDY_SUPABASE_PUBLISHABLE_KEY } from "@/lib/study-api";
import { escapeHtml, sendTransactionalEmail } from "@/lib/registration";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization") || "";
  const userId = await getSupabaseUserIdFromRequest(request);
  if (!userId || !/^Bearer\s+.+$/i.test(authorization)) {
    return NextResponse.json({ error: "Accedi nuovamente a Notebook Scuola." }, { status: 401 });
  }
  if (!STUDY_SUPABASE_URL || !STUDY_SUPABASE_PUBLISHABLE_KEY) {
    return NextResponse.json({ error: "Il servizio Studio non è configurato." }, { status: 503 });
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Segnalazione non valida." }, { status: 400 });
    }
    const response = await fetch(STUDY_SUPABASE_URL + "/functions/v1/study-api/safety/report", {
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
    const result = await response.json().catch(() => ({ error: "Risposta non valida dal servizio di segnalazione." }));
    const messageId = typeof body.message_id === "string" && /^[0-9a-f-]{36}$/i.test(body.message_id)
      ? body.message_id
      : "";
    if (process.env.VERCEL_ENV === "production" && response.ok && result?.reported === true && messageId) {
      try {
        const reportedAt = new Date().toISOString();
        await sendTransactionalEmail({
          to: "abbafre08@gmail.com",
          subject: "Nuova segnalazione di una risposta AI - Notebook Scuola",
          text: [
            "È stata registrata una segnalazione di una risposta AI in Notebook Scuola Studio.",
            "Account ID: " + userId,
            "Messaggio ID: " + messageId,
            "Data UTC: " + reportedAt,
            "Il testo della domanda e della risposta non è incluso in questa email.",
            "Consulta il registro study_safety_events nel progetto Supabase AI-Prod.",
          ].join("\\n"),
          html: [
            "<p>È stata registrata una segnalazione di una risposta AI in Notebook Scuola Studio.</p>",
            "<p>Account ID: <code>" + escapeHtml(userId) + "</code><br/>Messaggio ID: <code>" + escapeHtml(messageId) + "</code><br/>Data UTC: " + escapeHtml(reportedAt) + "</p>",
            "<p>Il testo della domanda e della risposta non è incluso in questa email. Consulta il registro <code>study_safety_events</code> nel progetto Supabase AI-Prod.</p>",
          ].join(""),
          idempotencyKey: "study-ai-report-" + messageId,
        });
      } catch {
        console.error("[Studio report] Support notification could not be sent.");
      }
    }
    return NextResponse.json(result, {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Il servizio di segnalazione non è momentaneamente disponibile." }, { status: 503 });
  }
}
