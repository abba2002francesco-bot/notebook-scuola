import Link from "next/link";

export default function ParentConsentDisabledPage() {
  return (
    <div className="container page">
      <div className="panel auth-wrap">
        <span className="eyebrow">Notebook Scuola</span>
        <h1>Registrazione non disponibile.</h1>
        <p>Notebook Scuola è riservato alle persone che hanno compiuto almeno 14 anni. Non è più previsto un percorso di registrazione per chi ha meno di 14 anni tramite autorizzazione genitoriale.</p>
        <p>Le autorizzazioni e gli account creati in precedenza non vengono cancellati da questa modifica.</p>
        <Link className="button button-primary" style={{ width: "100%" }} href="/registrati">Vai alla registrazione</Link>
      </div>
    </div>
  );
}
