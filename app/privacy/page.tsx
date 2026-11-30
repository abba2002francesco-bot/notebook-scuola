import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Informativa privacy | Notebook Scuola",
  description: "Informativa sul trattamento dei dati personali e sull’uso facoltativo dei servizi Google e Anthropic in Notebook Scuola.",
  alternates: { canonical: "/privacy" },
};

const updatedAt = "30 novembre 2026";

export default function PrivacyPage() {
  return (
    <div className="container page">
      <article className="panel form-panel" style={{ maxWidth: 900, margin: "0 auto" }}>
        <span className="eyebrow">Trasparenza e protezione dei dati</span>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(28px, 5vw, 38px)", letterSpacing: -1, lineHeight: 1.15 }}>
          Informativa sulla privacy
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 13 }}>Ultimo aggiornamento: {updatedAt}</p>

        <div style={{ color: "var(--ink)", lineHeight: 1.75, overflowWrap: "anywhere" }}>
          <h2>1. Titolare del trattamento e contatti</h2>
          <p>
            Il titolare del trattamento dei dati personali raccolti attraverso Notebook Scuola, disponibile all’indirizzo <strong>https://notebookscuola.it</strong>, è <strong>Francesco Abba</strong> (di seguito, il “Titolare”).
          </p>
          <p>
            Email di contatto: <a href="mailto:abbafre08@gmail.com">abbafre08@gmail.com</a>.
            <br />
            Recapito postale del Titolare: <strong>Via del Melograno 16B, 41012 Carpi (MO), Italia</strong>.
          </p>
          <p>
            Per richieste relative ai dati personali, all’esercizio dei diritti o alla rimozione di contenuti è possibile scrivere all’indirizzo email indicato sopra. 
          </p>

          <h2>2. Che cos’è Notebook Scuola</h2>
          <p>
            Notebook Scuola è una community indipendente che permette agli utenti di consultare e condividere schede pubbliche contenenti collegamenti a notebook di Google NotebookLM, descrizioni, argomenti, tag e immagini di anteprima. I notebook originali e le relative fonti rimangono nei servizi Google: Notebook Scuola ospita le schede, i collegamenti e le immagini caricate dagli utenti e non è affiliato, sponsorizzato o approvato da Google o NotebookLM.
          </p>

          <h2>3. Quali dati trattiamo</h2>
          <h3>3.1 Dati dell’account e del profilo</h3>
          <p>
            Quando una persona crea un account o accede al servizio, vengono trattati l’indirizzo email e i dati tecnici necessari all’autenticazione, gestiti tramite Supabase Auth. La tabella pubblica dei profili contiene il nome visualizzato e il nome utente; non contiene l’indirizzo email. Il nome visualizzato e il nome utente sono consultabili dagli altri visitatori insieme ai contenuti pubblicati dall’utente.
          </p>

          <h3>3.1-b Registrazione e requisito minimo di età</h3>
          <p>
            La registrazione è riservata alle persone che hanno compiuto almeno 14 anni. Il modulo richiede la data di nascita dichiarata dall’utente; il server calcola l’età e rifiuta le richieste di registrazione per chi non ha ancora compiuto 14 anni. Per le richieste ammesse viene creato un ticket monouso e inviato un link personale all’indirizzo email indicato. La data di nascita non viene conservata nel ticket di registrazione né nel profilo pubblico. La verifica del link dimostra il controllo della casella email, ma non costituisce da sola una verifica indipendente dell’età. Non vengono più avviate nuove richieste di consenso genitoriale. I dati e le prove raccolti durante il precedente percorso genitoriale restano conservati per i tempi indicati nella sezione sulla conservazione e non vengono cancellati da questa modifica.
          </p>
          <p>
            Per la registrazione attuale vengono trattati il nome visualizzato, l’indirizzo email, la dichiarazione di correttezza della data di nascita e i dati tecnici del ticket monouso (identificativo, tipo di autorizzazione, data di creazione, scadenza, eventuale consumo o revoca). Il link personale per la verifica email scade dopo 30 minuti. Le email transazionali sono inviate tramite Resend. Le informazioni relative a eventuali consensi genitoriali raccolti prima dell’introduzione del requisito 14+ sono trattate come dati storici e conservate secondo i tempi applicabili; non vengono create nuove richieste di questo tipo.
          </p>

          <h3>3.2 Contenuti pubblicati e attività della community</h3>
          <p>Quando un utente pubblica o interagisce con una scheda, il servizio può trattare:</p>
          <ul>
            <li>titolo, link pubblico NotebookLM, materia, livello scolastico, argomento e, se inserita, scuola;</li>
            <li>tag, tipi di contenuto selezionati, descrizione e numero delle fonti;</li>
            <li>immagini di anteprima caricate dall’utente (il sistema accetta immagini JPEG, PNG o WebP, entro i limiti mostrati nel modulo);</li>
            <li>commenti, voti di utilità, preferiti e segnalazioni, inclusi i relativi dati di account, data e contenuto della segnalazione.</li>
          </ul>
          <p>
            Le schede dei notebook, i commenti, i nomi utente, i nomi visualizzati e le immagini di anteprima sono destinati alla consultazione pubblica. I preferiti sono personali. Le segnalazioni non sono mostrate agli altri utenti e sono accessibili al Titolare per la loro gestione. Prima di pubblicare, l’utente deve verificare che il link e i materiali possano essere condivisi e non deve inserire dati personali, immagini identificabili o informazioni riservate di altre persone, in particolare di minori.
          </p>

          <h3>3.3 Collegamento facoltativo a Google e lettura dei notebook</h3>
          <p>
            Se l’utente sceglie di collegare il proprio account Google, Notebook Scuola avvia una procedura OAuth con il permesso di sola lettura <code>https://www.googleapis.com/auth/notebook.readonly</code>. Il servizio legge l’elenco dei notebook di proprietà dell’account collegato e, per il notebook selezionato, il titolo e i metadati delle fonti (nome visualizzato, tipo e stato), per compilare il titolo e contare le fonti. Il servizio non modifica né elimina notebook o fonti e non scarica il testo integrale dei documenti, le conversazioni o gli artefatti generati.
          </p>
          <p>
            Il codice attuale non scarica il testo integrale dei documenti sorgente, le conversazioni di NotebookLM o gli artefatti generati. Il token di rinnovo restituito da Google viene cifrato con AES-256-GCM e conservato in un cookie <code>HttpOnly</code>, <code>Secure</code> in produzione e <code>SameSite=Lax</code>, con durata tecnica massima configurata di 60 giorni; il cookie temporaneo che protegge la procedura OAuth dura 10 minuti. Quando l’utente scollega Google dal sito, Notebook Scuola tenta di revocare il token presso Google e cancella il cookie locale; l’utente può inoltre revocare l’accesso dalle impostazioni del proprio Account Google. La connessione è facoltativa e i campi possono essere compilati manualmente. Durante la Public Preview della Gemini Notebook API sono supportati soltanto gli account Google personali, non gli account Google Workspace. Prima di collegare l’account, l’utente deve aver già effettuato almeno un accesso a Gemini Notebook/NotebookLM con lo stesso account Google.
          </p>

          <h3>3.4 Suggerimenti generati con Claude</h3>
          <p>
            La funzione di suggerimento è predisposta per utilizzare Anthropic tramite Claude API, ma in questo ambiente è temporaneamente disattivata durante la verifica contrattuale, organizzativa e privacy. Quando sarà abilitata dal Gestore, soltanto dopo una scelta esplicita e facoltativa dell’utente, potrà inviare il titolo del notebook e fino a 100 elementi di metadati delle fonti (nome visualizzato, tipo e stato). Non vengono inviati tramite questa funzione i testi integrali dei documenti, le conversazioni o gli artefatti del notebook. Claude potrà restituire suggerimenti per materia, livello, argomento, descrizione, tag e categorie di contenuto; l’utente dovrà controllarli e potrà modificarli prima della pubblicazione. La generazione AI non decide automaticamente se una persona possa accedere al servizio e non produce decisioni con effetti giuridici sull’utente.
          </p>
          <p>
            Quando la funzione sarà abilitata, l’invio ad Anthropic sarà subordinato a una scelta separata, facoltativa e non preselezionata. Se non viene autorizzato, i campi potranno essere compilati manualmente. Le richieste Claude sono configurate con il parametro inference_geo="us", che limita l’inferenza a infrastruttura negli Stati Uniti. La localizzazione dei dati conservati a riposo è regolata separatamente dall’impostazione Workspace Geo della Console Anthropic. La documentazione Anthropic attualmente indica Workspace Geo US; non è quindi garantita una localizzazione esclusivamente europea. Secondo i termini commerciali Anthropic, gli input e gli output inviati tramite API vengono normalmente eliminati dal backend entro 30 giorni dal ricevimento o dalla generazione. Si applicano eccezioni, tra l'altro, quando è richiesta una conservazione più lunga per far rispettare la Usage Policy o per obblighi di legge. Se una conversazione viene segnalata dai sistemi automatici Trust & Safety come possibile violazione della Usage Policy, gli input e gli output possono essere conservati fino a 2 anni e i punteggi di classificazione Trust & Safety fino a 7 anni. Notebook Scuola non dispone di un accordo Zero Data Retention (ZDR). Anthropic dichiara che i dati dei clienti API non vengono utilizzati per addestrare i modelli senza autorizzazione espressa. Notebook Scuola non vende i dati e non li utilizza per pubblicità.
          </p>

          <h3>3.5 Studio e assistente AI</h3>
          <p>
            Nell'area Studio l'utente può caricare file PDF, DOCX e PPTX, che vengono conservati in un archivio privato e sottoposti a estrazione del testo e suddivisione in segmenti per consentire la ricerca nei documenti. Il servizio può inoltre conservare appunti, conversazioni, messaggi, risposte e riferimenti alle pagine delle fonti nel database privato di Notebook Scuola. Questi contenuti non sono pubblici e sono associati all'account che li ha caricati o creati.
          </p>
          <p>
            L'assistente AI Studio è predisposto per utilizzare Anthropic tramite Claude API e modello Claude Haiku 5.5, ma rimane disattivato finché il Gestore non completa le verifiche contrattuali, privacy e sui trasferimenti e non lo abilita esplicitamente. Quando sarà attivo, soltanto dopo il consenso specifico dell'utente o, nei casi previsti dal percorso di registrazione, del genitore o tutore, all'invio di una domanda Notebook Scuola trasmetterà ad Anthropic la domanda, fino a 6 estratti pertinenti recuperati dai documenti (ciascuno limitato tecnicamente a 1.800 caratteri), i relativi nomi dei file e riferimenti alle pagine, e fino a 4 messaggi precedenti della conversazione, ciascuno limitato tecnicamente a 2.600 caratteri. Non viene inviato tramite la richiesta AI il file originale completo né l'intero archivio delle fonti. Le richieste sono configurate per l'inferenza su infrastruttura negli Stati Uniti. La risposta generata e i riferimenti alle fonti utilizzate vengono restituiti a Notebook Scuola e salvati nella cronologia privata.
          </p>
          <p>
            Per la sicurezza, prima della generazione viene inoltre inviato ad Anthropic il solo testo della domanda per una classificazione automatica; dopo la generazione viene inviato allo stesso provider anche il testo della bozza di risposta per un secondo controllo. Il controllo iniziale non invia gli estratti dei documenti o la cronologia; il controllo finale riguarda la risposta generata. Tutte queste richieste sono configurate per l'inferenza negli Stati Uniti. Se un controllo blocca il contenuto o non è disponibile, la risposta non viene mostrata e non viene salvata. Queste verifiche comportano ulteriori elaborazioni tramite Claude, oltre alla generazione della risposta.
          </p>
          <p>
            Per monitoraggio e segnalazioni, Notebook Scuola registra eventi tecnici di sicurezza con l'identificativo dell'utente, l'identificativo del notebook o del messaggio segnalato, la categoria dell'evento e la data. Il registro non contiene il testo della domanda, i testi estratti dai documenti o la risposta generata; è accessibile soltanto al backend e viene cancellato automaticamente dopo 90 giorni. L'utente può segnalare una risposta direttamente dall'interfaccia Studio. In produzione, una segnalazione o un segnale automatico di possibile rischio urgente invia al supporto una notifica email con gli identificativi dell'account e del notebook o messaggio, la categoria dell'evento e la data; il testo della conversazione non è incluso.
          </p>
          <p>
            Il provider previsto è Anthropic tramite Claude API e modello Claude Haiku 5.5; l'integrazione è attualmente disattivata. Prima di un'eventuale attivazione, il Titolare deve completare la verifica dei termini commerciali, del DPA, dei sub-responsabili e delle garanzie per i trasferimenti internazionali. Secondo la policy commerciale Anthropic, quando l'API sarà utilizzata gli input e gli output vengono normalmente eliminati dal backend entro 30 giorni dal ricevimento o dalla generazione. In caso di segnalazione da parte dei sistemi automatici Trust & Safety per una possibile violazione della Usage Policy, gli input e gli output possono essere conservati fino a 2 anni e i punteggi di classificazione Trust & Safety fino a 7 anni; si applicano inoltre le eccezioni previste per obblighi di legge e applicazione della Usage Policy. Notebook Scuola non dispone di un accordo Zero Data Retention (ZDR). Anthropic dichiara che i dati dei clienti API non vengono usati per addestrare i modelli senza autorizzazione espressa. Queste regole del provider non incidono sulla conservazione separata della cronologia, dei file e dei messaggi nel database privato di Notebook Scuola. La Workspace Geo, che regola la localizzazione dei dati a riposo, è distinta dalla geografia d'inferenza; la documentazione Anthropic attualmente indica Workspace Geo US. Dettagli: <a href="https://platform.claude.com/docs/it/manage-claude/api-and-data-retention" target="_blank" rel="noreferrer">conservazione API Anthropic</a> e <a href="https://platform.claude.com/docs/it/build-with-claude/data-residency" target="_blank" rel="noreferrer">residenza dei dati</a>.
          </p>
          <p>
            L'assistente è facoltativo. Se il consenso non viene prestato o viene revocato, le funzioni Studio che non richiedono il provider AI restano separate e la richiesta non viene trasmessa ad Anthropic. Le risposte generate possono contenere errori o omissioni e devono essere verificate dallo studente; l'assistente non sostituisce il docente e non assume decisioni con effetti giuridici sull'utente.
          </p>

          <h3>3.6 Dati tecnici e statistiche</h3>
          <p>
            Il sito è ospitato su Vercel e integra Vercel Web Analytics. Secondo la documentazione del fornitore, Web Analytics non utilizza cookie di terze parti e genera statistiche aggregate a partire da dati anonimizzati o pseudonimizzati, che possono includere data e ora della visualizzazione, pagina visitata, provenienza, area geografica approssimativa, tipo di dispositivo, sistema operativo e browser. Vercel descrive un identificatore di visita basato su hash con durata di sessione limitata. Per i dettagli aggiornati si rinvia alla <a href="https://vercel.com/docs/analytics/privacy-policy" target="_blank" rel="noreferrer">documentazione privacy di Vercel Analytics</a>.
          </p>
          <p>
            Il sito carica inoltre i caratteri tipografici DM Sans e Manrope tramite Google Fonts: quando il browser richiede tali risorse, Google può ricevere i dati tecnici necessari a effettuare la richiesta, come l’indirizzo IP e le informazioni del browser. La sessione di accesso gestita da Supabase viene mantenuta nel browser tramite l’archiviazione locale prevista dalla libreria Supabase. Per limitare gli abusi, le richieste di registrazione e le generazioni AI utilizzano identificatori hash derivati da elementi come IP ed email; i provider di hosting possono inoltre trattare log tecnici secondo le proprie informative.
          </p>

          <h2>4. Finalità e basi giuridiche</h2>
          <ul>
            <li><strong>Creare e gestire account, autenticare gli utenti, mantenere profili e consentire pubblicazione, modifica, commenti, voti e preferiti:</strong> esecuzione del servizio richiesto e delle condizioni d’uso, art. 6, par. 1, lett. b) GDPR.</li>
            <li><strong>Proteggere il sito, prevenire abusi, gestire segnalazioni e mantenere sicurezza e funzionamento:</strong> legittimo interesse del Titolare, art. 6, par. 1, lett. f) GDPR, da bilanciare con i diritti degli utenti.</li>
            <li><strong>Collegare l’account Google e leggere i metadati del notebook selezionato:</strong> richiesta volontaria dell’utente e autorizzazione OAuth Google; il collegamento può essere interrotto in qualsiasi momento.</li>
            <li><strong>Inviare ad Anthropic il titolo e i metadati delle fonti per generare suggerimenti:</strong> consenso facoltativo dell’utente, art. 6, par. 1, lett. a) GDPR, revocabile modificando la scelta nell’interfaccia, ove disponibile.</li>
            <li><strong>Utilizzare l'assistente AI Studio:</strong> consenso specifico e facoltativo dell'utente, art. 6, par. 1, lett. a) GDPR; per gli account che seguono il percorso di registrazione con consenso genitoriale, è richiesta una distinta autorizzazione del genitore o tutore. Il consenso può essere revocato dall'area Studio e, per i genitori, anche contattando il Titolare.</li>
            <li><strong>Rispettare obblighi di legge e richieste legittime delle autorità:</strong> adempimento di obblighi legali, art. 6, par. 1, lett. c) GDPR, quando applicabile.</li>
            <li><strong>Misurare in forma aggregata l’utilizzo del sito:</strong> interesse a comprendere il funzionamento e migliorare il servizio; la base giuridica e l’eventuale necessità di ulteriori misure devono essere confermate dal Titolare prima del lancio.</li>
          </ul>

          <h2>5. Natura dei dati e conseguenze del mancato conferimento</h2>
          <p>
            L’indirizzo email e i dati strettamente necessari all’autenticazione sono necessari per creare e utilizzare un account. Senza tali dati non è possibile offrire le funzioni riservate agli utenti registrati. La connessione Google, l’invio di metadati ad Anthropic per i suggerimenti e l'utilizzo dell'assistente AI Studio sono facoltativi. Se l'utente non autorizza l'assistente, o revoca il consenso, può continuare a utilizzare le funzioni di Studio che non richiedono l'elaborazione AI. I campi indicati come facoltativi nel modulo non sono necessari per inviare una scheda.
          </p>

          <h2>6. Destinatari e fornitori</h2>
          <p>I dati possono essere trattati, secondo le rispettive funzioni e condizioni contrattuali, dai seguenti fornitori:</p>
          <ul>
            <li><strong>Supabase:</strong> autenticazione, database e archiviazione delle immagini di anteprima;</li>
            <li><strong>Vercel:</strong> hosting, distribuzione del sito e statistiche Web Analytics;</li>
            <li><strong>Google:</strong> autenticazione OAuth, Gemini Notebook API per leggere i notebook e i metadati autorizzati dall’utente, e Google Fonts;</li>
            <li><strong>Anthropic:</strong> generazione facoltativa dei suggerimenti per le schede, dell'assistenza AI Studio e dei controlli automatici di sicurezza descritti sopra, soltanto dopo il consenso specifico;</li>
            <li><strong>Resend:</strong> invio delle email di verifica account e delle comunicazioni transazionali o di sicurezza;</li>
            <li><strong>OVHcloud:</strong> registrazione e gestione del dominio e dei relativi DNS.</li>
          </ul>
          <p>
            I ruoli dei singoli fornitori (responsabile del trattamento o titolare autonomo) sono determinati in base ai servizi effettivamente utilizzati e alla documentazione contrattuale applicabile. I fornitori trattano i dati secondo le proprie informative, condizioni di servizio e, ove applicabile, gli accordi sul trattamento dei dati.
          </p>

          <h2>7. Trasferimenti fuori dallo Spazio economico europeo</h2>
          <p>
            Il progetto Supabase utilizzato per i dati dell'area Studio è ospitato nella regione <strong>eu-west-1 (Irlanda)</strong>. Per le richieste Claude, Notebook Scuola imposta esplicitamente <code>inference_geo="us"</code>: l'inferenza viene quindi eseguita su infrastruttura negli <strong>Stati Uniti</strong>. La <strong>Workspace Geo</strong> di Anthropic regola la localizzazione dei dati archiviati a riposo ed è distinta dalla geografia d'inferenza. La documentazione Anthropic attualmente indica solo Workspace Geo <code>us</code>: i dati elaborati tramite il workspace API vanno quindi considerati archiviati negli <strong>Stati Uniti</strong>. Non è garantita una residenza esclusivamente europea. Il Titolare deve verificare l'accordo sul trattamento, i sub-responsabili e le garanzie applicabili ai trasferimenti internazionali prima di attivare il servizio.
          </p>

          <h2>8. Tempi di conservazione</h2>
          <ul>
            <li><strong>Account e profilo:</strong> per il tempo in cui l’account rimane attivo; in caso di richiesta di cancellazione, i dati vengono eliminati o resi non identificabili, salvo ciò che deve essere conservato per obbligo di legge o per accertare, esercitare o difendere un diritto.</li>
            <li><strong>Schede e immagini pubblicate:</strong> fino alla cancellazione da parte dell’autore o alla rimozione da parte del Titolare; eventuali copie tecniche di backup seguono i tempi dei rispettivi fornitori.</li>
            <li><strong>Commenti, voti e preferiti:</strong> per il tempo necessario a fornire le relative funzioni e fino alla loro cancellazione o alla cancellazione dell’account, fatte salve eventuali esigenze legali.</li>
            <li><strong>Segnalazioni:</strong> per il tempo necessario a esaminarle e documentare la gestione, poi cancellate o rese non identificabili quando non più necessarie.</li>
            <li><strong>Collegamento Google:</strong> il cookie cifrato ha una durata tecnica massima configurata di 60 giorni, salvo scollegamento anticipato; il cookie temporaneo OAuth dura 10 minuti. La revoca presso Google può essere effettuata anche dalle impostazioni dell’Account Google.</li>
            <li><strong>Registrazioni e dati storici di consenso genitoriale:</strong> i ticket di registrazione sono monouso e scadono nei termini indicati sopra; le eventuali richieste e prove di consenso genitoriale raccolte prima dell’introduzione del requisito 14+ sono conservate per il tempo necessario a documentare le operazioni e tutelare eventuali diritti, quindi cancellate o rese non identificabili quando non più necessarie. Non vengono avviate nuove richieste genitoriali.</li>
            <li><strong>File, testi estratti, appunti e conversazioni Studio:</strong> restano nel database e nell'archivio privato finché l'utente non li elimina o non chiede la cancellazione dell'account, salvo obblighi legali o necessità di tutela dei diritti; i backup seguono i periodi tecnici del fornitore.</li>
            <li><strong>Richieste e risposte elaborate da Anthropic:</strong> gli input e gli output inviati tramite API vengono normalmente eliminati dal backend entro 30 giorni dal ricevimento o dalla generazione. Se i sistemi automatici Trust & Safety segnalano una possibile violazione della Usage Policy, gli input e gli output possono essere conservati fino a 2 anni e i punteggi di classificazione Trust & Safety fino a 7 anni; restano inoltre possibili le eccezioni per obblighi di legge e applicazione della Usage Policy. Notebook Scuola conserva separatamente la propria cronologia privata finché l'utente non la elimina o non chiede la cancellazione dell'account.</li>
            <li><strong>Eventi di consenso AI:</strong> registrazione, versione del testo, eventuali passaggi relativi ad account storici e revoca sono conservati per documentare le scelte e gestire le richieste. I token storici dei link genitoriali sono conservati solo come hash e i relativi link avevano scadenza di 48 ore. La durata definitiva della conservazione documentale deve essere definita dal Titolare in base agli obblighi applicabili.</li>
            <li><strong>Registro degli eventi di sicurezza Studio:</strong> conserva esclusivamente identificativi tecnici, categoria e data dell'evento (non prompt, estratti o risposte) per un massimo di 90 giorni; i record scaduti vengono eliminati quotidianamente. In produzione, una segnalazione o un segnale automatico di possibile rischio urgente genera una notifica al supporto tramite Resend, senza includere il testo della conversazione.</li>
            <li><strong>Identificatori anti-abuso:</strong> gli identificatori hash utilizzati per i limiti alle richieste sono associati a finestre di conteggio di un’ora; quando la funzione di controllo viene eseguita, elimina le righe non aggiornate da più di 48 ore.</li>
            <li><strong>Statistiche:</strong> secondo i periodi e le modalità indicati da Vercel per Web Analytics; il fornitore descrive un identificatore di visita di sessione eliminato dopo 24 ore e dati statistici aggregati.</li>
          </ul>
          <p>
            Le copie di backup e i log tecnici possono permanere per i periodi operativi previsti dai fornitori, anche dopo la cancellazione dai sistemi attivi; vengono gestiti secondo le procedure tecniche di sicurezza e cancellazione dei rispettivi servizi.
          </p>

          <h2>9. Diritti degli interessati</h2>
          <p>
            Nei casi previsti dal GDPR, l’interessato può chiedere accesso ai dati, rettifica, cancellazione, limitazione del trattamento, portabilità e può opporsi ai trattamenti basati sul legittimo interesse. Quando il trattamento si basa sul consenso, questo può essere revocato in qualsiasi momento senza pregiudicare la liceità del trattamento precedente alla revoca.
          </p>
          <p>
            Le richieste possono essere inviate a <a href="mailto:abbafre08@gmail.com">abbafre08@gmail.com</a>. L’interessato ha inoltre diritto di proporre reclamo al <a href="https://www.garanteprivacy.it/" target="_blank" rel="noreferrer">Garante per la protezione dei dati personali</a>. Il Titolare può chiedere informazioni aggiuntive ragionevoli per verificare l’identità del richiedente.
          </p>

          <h2>10. Minori e contenuti scolastici</h2>
          <p>
            Notebook Scuola è riservato alle persone che hanno compiuto almeno 14 anni; le nuove richieste di registrazione per chi ha meno di 14 anni vengono rifiutate anche dal server e non è più previsto un percorso di autorizzazione genitoriale per creare nuovi account. Il requisito viene controllato sulla base della data di nascita dichiarata dall’utente. Il link email verifica il controllo della casella, ma non costituisce una verifica indipendente dell’età. Gli account e i dati relativi a registrazioni effettuate prima di questa modifica non vengono cancellati automaticamente; gli account storici collegati al precedente percorso genitoriale non sono convertiti automaticamente nel nuovo percorso. Le persone tra 14 e 17 anni restano minorenni. La soglia italiana dei 14 anni per il consenso digitale non le rende maggiorenni e non elimina gli obblighi specifici di tutela. Prima di consentire a utenti di età inferiore a 18 anni l’interazione diretta con Claude API, il Titolare deve completare e documentare un sistema di age assurance adeguato e le misure richieste per i servizi destinati ai minori, tra cui moderazione e filtraggio, monitoraggio e gestione delle segnalazioni, istruzioni educative e procedure di intervento; fino a tale verifica Claude non deve essere reso disponibile pubblicamente agli utenti minorenni. Per usare l’assistente AI è previsto un consenso aggiuntivo e distinto; gli account storici collegati al precedente percorso genitoriale restano soggetti alle verifiche e alle eventuali autorizzazioni specifiche previste per loro. Il servizio applica controlli automatici di sicurezza alle domande e alle bozze delle risposte, mostra in modo persistente all’inizio e durante ogni sessione di chat che l’assistente è un sistema AI e non una persona, consente di segnalare le risposte e registra eventi tecnici senza conservarne il contenuto. Sono inoltre predisposte istruzioni del tutor per mantenere contenuti appropriati a studenti minorenni, non chiedere identificativi personali e indirizzare le situazioni di pericolo a un adulto di fiducia e ai servizi competenti. Queste misure riducono alcuni rischi ma non garantiscono che ogni contenuto inappropriato venga individuato. L’assistente resta bloccato finché i requisiti applicabili e il consenso richiesto non sono registrati e può essere disattivato mediante revoca. Gli utenti non devono condividere dati personali, immagini identificabili, voti o documenti scolastici di terzi non necessari, soprattutto se riguardano altri minori.
          </p>

          <h2>11. Sicurezza</h2>
          <p>
            Il progetto utilizza controlli di accesso al database (Row Level Security), sessioni di autenticazione gestite da Supabase e, per il collegamento Google, un token cifrato in un cookie protetto. Nessuna misura tecnica può garantire una sicurezza assoluta; gli utenti devono proteggere le credenziali del proprio account e non condividere dati riservati nelle schede o nei commenti.
          </p>

          <h2>12. Modifiche all’informativa</h2>
          <p>
            Questa informativa può essere aggiornata in caso di modifiche al sito, ai fornitori o alle modalità di trattamento. La versione vigente sarà pubblicata su questa pagina con la relativa data di aggiornamento.
          </p>

        </div>

        <p style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
          <Link className="button button-secondary" href="/termini">Leggi i termini di servizio</Link>
          <Link className="button button-primary" href="/">Torna alla raccolta</Link>
        </p>
      </article>
    </div>
  );
}