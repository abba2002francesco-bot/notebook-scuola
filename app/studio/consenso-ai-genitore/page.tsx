"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";

export default function AiGuardianConsentPage() {
  const [token, setToken] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianRelationship, setGuardianRelationship] = useState("genitore");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const value = fragment.get("token") || query.get("token") || "";
    setToken(value);
    if (fragment.has("token") || query.has("token")) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!token) {
      setError("Il collegamento non contiene un codice valido. Apri nuovamente il link ricevuto via email.");
      return;
    }
    if (!accepted) {
      setError("Per proseguire devi selezionare la casella e autorizzare il trattamento descritto.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/studio/ai-consent/guardian", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          action: "grant",
          guardianName,
          guardianRelationship,
          accepted,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result.error || "Non è stato possibile registrare l'autorizzazione.");
        return;
      }
      setSuccess(result.message || "Autorizzazione registrata.");
    } catch {
      setError("Connessione non disponibile. Riprova.");
    } finally {
      setBusy(false);
    }
  }

  async function decline() {
    setError("");
    setSuccess("");
    if (!token) {
      setError("Il collegamento non contiene un codice valido.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/studio/ai-consent/guardian", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action: "decline" }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result.error || "Non è stato possibile rifiutare la richiesta.");
        return;
      }
      setSuccess(result.message || "Richiesta rifiutata.");
    } catch {
      setError("Connessione non disponibile. Riprova.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container page">
      <div className="panel auth-wrap">
        <span className="eyebrow"><ShieldCheck size={14} /> Consenso specifico all'assistente AI</span>
        <h1>Autorizzazione per Notebook Scuola Studio.</h1>
        <p>
          Questa richiesta è separata dall'autorizzazione data in precedenza per creare l'account.
          Non è obbligatorio accettare: lo studente potrà continuare a utilizzare le funzioni che non
          richiedono l'assistente AI.
        </p>

        <div className="alert" style={{ margin: "18px 0", lineHeight: 1.65 }}>
          <strong>Quali dati possono essere inviati ad Anthropic?</strong>
          <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
            <li>la domanda scritta dallo studente;</li>
            <li>fino a 6 brevi estratti pertinenti dei documenti caricati, non il file originale completo;</li>
            <li>fino a 4 messaggi precedenti della conversazione, entro i limiti tecnici indicati nell'informativa.</li>
          </ul>
          <p style={{ margin: "10px 0 0" }}>
            Il servizio usa Anthropic tramite Claude API. La domanda viene sottoposta a un controllo automatico di sicurezza prima della generazione e la bozza della risposta viene controllata prima di essere mostrata. Le richieste sono configurate per eseguire l'inferenza su infrastruttura negli Stati Uniti. Anthropic documenta attualmente solo Workspace Geo `us`, che determina anche dove vengono archiviati i dati a riposo. I dati elaborati tramite il workspace API vanno quindi considerati trasferiti e conservati negli Stati Uniti; non è garantito un trattamento esclusivamente nello Spazio economico europeo. Anthropic dichiara che i contenuti delle richieste Messages API non sono conservati per impostazione predefinita quando la funzionalità non richiede archiviazione; contenuti segnalati dai sistemi di sicurezza possono essere conservati fino a 2 anni, mentre i contenuti conservati seguono la policy standard di cancellazione (entro 30 giorni quando applicabile). Notebook Scuola non dispone di un accordo Zero Data Retention (ZDR). I file originali completi non vengono inviati nella richiesta.
          </p>
        </div>

        <p>
          Prima di decidere, leggi l'<Link href="/privacy" target="_blank">informativa privacy aggiornata</Link>
          {" "}e i <Link href="/termini" target="_blank">termini di servizio</Link>.
        </p>

        {success ? (
          <div className="alert alert-success" role="status">{success}</div>
        ) : (
          <>
            <form onSubmit={submit}>
              <div className="field">
                <label htmlFor="ai-guardian-name">Nome e cognome del genitore o tutore</label>
                <input
                  id="ai-guardian-name"
                  type="text"
                  autoComplete="name"
                  maxLength={100}
                  required
                  value={guardianName}
                  onChange={(event) => setGuardianName(event.target.value)}
                  placeholder="Inserisci il nome dichiarato in fase di registrazione"
                />
              </div>

              <div className="field">
                <label htmlFor="ai-guardian-relationship">Rapporto con lo studente</label>
                <select
                  id="ai-guardian-relationship"
                  required
                  value={guardianRelationship}
                  onChange={(event) => setGuardianRelationship(event.target.value)}
                >
                  <option value="genitore">Genitore</option>
                  <option value="tutore">Tutore</option>
                  <option value="affidatario">Affidatario</option>
                </select>
              </div>

              <div className="field">
                <label style={{ display: "flex", alignItems: "flex-start", gap: 10, fontWeight: 500, lineHeight: 1.55 }}>
                  <input
                    type="checkbox"
                    checked={accepted}
                    onChange={(event) => setAccepted(event.target.checked)}
                    required
                    style={{ width: 17, minWidth: 17, marginTop: 3, accentColor: "var(--accent)" }}
                  />
                  <span>
                    Dichiaro di esercitare la responsabilità genitoriale o tutoriale sullo studente,
                    di aver letto l'informativa e autorizzo, per la finalità descritta, il trattamento
                    dei dati dello studente tramite l'assistente AI Notebook Scuola Studio e la
                    trasmissione ad Anthropic/Claude dei dati e dei contenuti sopra indicati, inclusi i controlli automatici di sicurezza descritti nell’informativa privacy.
                  </span>
                </label>
              </div>

              {error && <div className="alert alert-error" role="alert">{error}</div>}

              <button className="button button-primary" style={{ width: "100%" }} disabled={busy || !token}>
                {busy ? "Registrazione in corso…" : "Autorizza l'assistente AI"}
                <ShieldCheck size={16} />
              </button>
            </form>

            <button
              type="button"
              className="button button-secondary"
              style={{ width: "100%", marginTop: 10 }}
              disabled={busy || !token}
              onClick={() => void decline()}
            >
              Non autorizzo l'assistente AI
            </button>
          </>
        )}

        {!token && !success && (
          <div className="alert alert-error" role="alert">
            Non trovo il codice di autorizzazione. Apri il collegamento completo ricevuto via email.
          </div>
        )}

        <p className="auth-switch">
          Se non riconosci questa richiesta o non eserciti la responsabilità sullo studente, non autorizzarla.
        </p>
      </div>
    </div>
  );
}
