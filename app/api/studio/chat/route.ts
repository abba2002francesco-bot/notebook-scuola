import { NextRequest, NextResponse } from "next/server";
import { getSupabaseUserIdFromRequest } from "@/lib/notebooklm-google";
import { STUDY_API_CHAT_URL, STUDY_SUPABASE_PUBLISHABLE_KEY } from "@/lib/study-api";
import { escapeHtml, sendTransactionalEmail } from "@/lib/registration";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function authorize(request: NextRequest) {
  const authorization = request.headers.get("authorization") || "";
  const userId = await getSupabaseUserIdFromRequest(request);
  if (!userId || !/^Bearer\s+.+$/i.test(authorization)) {
    return { error: NextResponse.json({ error: "Accedi nuovamente a Notebook Scuola." }, { status: 401 }) };
  }
  return { authorization, userId };
}

async function forward(request: NextRequest, method: "GET" | "POST") {
  const auth = await authorize(request);
  if ("error" in auth) return auth.error;

  try {
    let body: string | undefined;
    if (method === "POST") {
      const length = Number(request.headers.get("content-length") || "0");
      if (length > 16_384) return NextResponse.json({ error: "Richiesta troppo grande." }, { status: 413 });
      const parsed = await request.json().catch(() => null);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json({ error: "Richiesta non valida." }, { status: 400 });
      }
      body = JSON.stringify(parsed);
    }

    const endpoint = method === "GET" ? STUDY_API_CHAT_URL + "/status" : STUDY_API_CHAT_URL;
    const response = await fetch(endpoint, {
      method,
      headers: {
        apikey: STUDY_SUPABASE_PUBLISHABLE_KEY,
        Authorization: auth.authorization,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(method === "POST" ? 55_000 : 15_000),
    });
    const upstreamResult = await response.json().catch(() => ({ error: "Risposta non valida dal servizio Studio." }));
    if (process.env.VERCEL_ENV === "production" && method === "POST" && upstreamResult?.code === "SAFETY_SUPPORT") {
      try {
        const alertAt = new Date().toISOString();
        const workspaceId = body ? (JSON.parse(body) as Record<string, unknown>).workspace_id : null;
        await sendTransactionalEmail({
          to: "abbafre08@gmail.com",
          subject: "Avviso di sicurezza Studio - Notebook Scuola",
          text: [
            "Il controllo automatico ha rilevato un possibile bisogno di supporto urgente in Notebook Scuola Studio.",
            "Account ID: " + auth.userId,
            "Notebook ID: " + (typeof workspaceId === "string" ? workspaceId : "non disponibile"),
            "Codice evento: SAFETY_SUPPORT",
            "Data UTC: " + alertAt,
            "Non sono inclusi il testo della domanda, i documenti o la risposta AI.",
            "Consulta il registro study_safety_events nel progetto Supabase AI-Prod e valuta il follow-up secondo la procedura di tutela del servizio.",
          ].join("\\n"),
          html: [
            "<p>Il controllo automatico ha rilevato un possibile bisogno di supporto urgente in Notebook Scuola Studio.</p>",
            "<p>Account ID: <code>" + escapeHtml(auth.userId) + "</code><br/>Notebook ID: <code>" + escapeHtml(typeof workspaceId === "string" ? workspaceId : "non disponibile") + "</code><br/>Codice evento: <code>SAFETY_SUPPORT</code><br/>Data UTC: " + escapeHtml(alertAt) + "</p>",
            "<p>Non sono inclusi il testo della domanda, i documenti o la risposta AI. Consulta il registro <code>study_safety_events</code> nel progetto Supabase AI-Prod e valuta il follow-up secondo la procedura di tutela del servizio.</p>",
          ].join(""),
          idempotencyKey: "study-ai-safety-support-" + crypto.randomUUID(),
        });
      } catch {
        console.error("[Studio chat] Safety support notification could not be sent.");
      }
    }
    const previewTestMode = method === "GET" && upstreamResult?.consent_mode === "preview_test";
    const result = method === "GET" && upstreamResult && typeof upstreamResult === "object" && !Array.isArray(upstreamResult)
      ? {
          ...upstreamResult,
          consent_mutations_enabled: process.env.VERCEL_ENV === "production" || previewTestMode,
          preview_test_mode: previewTestMode,
        }
      : upstreamResult;
    return NextResponse.json(result, { status: response.status, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[Studio chat proxy] request failed", {
      method,
      message: error instanceof Error ? error.message.slice(0, 200) : "unknown",
    });
    return NextResponse.json({ error: "Il servizio AI non è momentaneamente raggiungibile. Riprova tra poco." }, { status: 503 });
  }
}

export async function GET(request: NextRequest) { return forward(request, "GET"); }
export async function POST(request: NextRequest) { return forward(request, "POST"); }
