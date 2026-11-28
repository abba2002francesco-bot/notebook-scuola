"use server";

import { NextRequest, NextResponse } from "next/server";
import { getSupabaseUserIdFromRequest } from "@/lib/notebooklm-google";
import { STUDY_SUPABASE_URL, STUDY_SUPABASE_PUBLISHABLE_KEY } from "@/lib/study-api";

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
    return NextResponse.json(result, {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Il servizio di segnalazione non è momentaneamente disponibile." }, { status: 503 });
  }
}
