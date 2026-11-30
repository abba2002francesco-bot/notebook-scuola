import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST() {
  return NextResponse.json(
    { error: "Il percorso di registrazione con consenso genitoriale non è più disponibile. Notebook Scuola è riservato a chi ha compiuto almeno 14 anni." },
    { status: 410, headers: { "Cache-Control": "no-store" } },
  );
}
