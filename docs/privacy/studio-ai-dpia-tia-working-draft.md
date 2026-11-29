# Notebook Scuola — valutazione preliminare DPIA / TIA

**Stato:** bozza interna di lavoro — non approvata, non firmata e non sostitutiva di consulenza legale o di una DPIA formale.  
**Ultimo aggiornamento:** 29 novembre 2026  
**Ambiente osservato:** ramo `feature/independent-study-workspace`, Vercel Preview e progetto Supabase DEV `notebook-scuola-ai-dev`.

> Questa bozza registra l'architettura tecnica osservata e le verifiche ancora aperte. Non conclude che il trattamento o il trasferimento internazionale siano già conformi. Va completata dal titolare del trattamento, confrontata con i contratti effettivamente applicabili e sottoposta a un professionista privacy prima dell'attivazione o della distribuzione pubblica delle funzioni AI.

## 1. Trattamento e obiettivi

Notebook Scuola è una piattaforma indipendente per consultare e condividere schede di risorse scolastiche. L'area Studio consente a un utente autenticato di creare notebook privati, caricare documenti didattici, estrarne il testo e cercare passaggi pertinenti. È prevista una funzione di tutor AI che genera risposte basate sui passaggi recuperati dalle fonti.

È presente anche una funzione distinta, nell'area di pubblicazione, che può proporre materia, livello, argomento, descrizione, tag e categorie a partire dal titolo del notebook e dai metadati delle fonti di Google NotebookLM.

Finalità previste:
- supporto didattico e spiegazione dei materiali caricati dallo studente;
- recupero di passaggi pertinenti dai documenti privati e citazione delle fonti;
- compilazione assistita, facoltativa, dei metadati di una scheda pubblica;
- prevenzione di contenuti dannosi e gestione delle segnalazioni di sicurezza.

Le funzioni AI sono facoltative e devono rimanere separate dalla possibilità di usare le funzioni non-AI.

## 2. Ruoli e soggetti

**Titolare previsto:** gestore persona fisica di Notebook Scuola, residente in Italia. I dati contrattuali definitivi dell'organizzazione Anthropic e la possibilità di stipulare i Commercial Terms come persona fisica senza Partita IVA sono in attesa di conferma scritta di Anthropic.

**Fornitori tecnici osservati:**
- Supabase: autenticazione, database e storage privato; il progetto DEV di Studio risiede in eu-west-1 (Irlanda).
- Vercel: hosting, build e distribuzione del sito.
- Resend: email transazionali per verifica dell'indirizzo, inviti e consensi.
- Google: OAuth e lettura dei notebook/metadati con il permesso NotebookLM di sola lettura.
- Anthropic: provider previsto per Claude API, suggerimenti di pubblicazione e tutor AI Studio; non va trattato come attivo finché non completate le approvazioni.

Per ciascun fornitore vanno raccolti e archiviati i DPA/termini, l'elenco dei sub-responsabili, le regioni, le politiche di conservazione e le garanzie di trasferimento applicabili. Non presumere che la stessa società o lo stesso DPA copra automaticamente ogni servizio o account.

## 3. Dati e flussi

### 3.1 Registrazione e account

La registrazione richiede nome visualizzato, email e data di nascita dichiarata. La data di nascita serve a instradare la procedura e non viene conservata nella richiesta genitoriale secondo il codice osservato.

- Per chi dichiara meno di 14 anni, prima della creazione dell'account viene inviata un'email a un genitore/tutore. Il responsabile dichiara il proprio ruolo, nome e relazione e autorizza la registrazione. Lo studente riceve poi un link personale.
- Per chi dichiara almeno 14 anni, viene inviato un link personale per verificare l'indirizzo email.
- La data di nascita è autodichiarata; il flusso non equivale a verifica documentale dell'identità o dell'età.
- Per Studio è previsto un consenso AI ulteriore e separato; per account creati tramite consenso genitoriale è previsto un ulteriore passaggio dedicato al genitore/tutore.

**Da decidere/documentare:** misure proporzionate e affidabili per verificare l'età quando il rischio del servizio lo richiede; obblighi e capacità contrattuale dei minori; tempi documentali per conservare le prove dei consensi.

### 3.2 Tutor AI Studio

Quando la funzione sarà autorizzata e attiva, il backend:
1. verifica la sessione dell'account tramite il progetto Auth principale;
2. verifica la proprietà del notebook, della conversazione e delle fonti nel database privato;
3. verifica la registrazione del consenso applicabile e i limiti d'uso;
4. recupera fino a 6 estratti pertinenti, ciascuno tecnicamente limitato a 1.800 caratteri;
5. invia ad Anthropic la domanda, gli estratti selezionati, i nomi dei file e i riferimenti alle pagine, e fino a 4 messaggi precedenti, ciascuno limitato a 2.600 caratteri;
6. salva domanda, risposta, citazioni e cronologia nel database privato di Notebook Scuola.

Il file originale completo non viene inviato nella richiesta di generazione. Prima della generazione viene inviato ad Anthropic il solo testo della domanda per la classificazione di sicurezza. Dopo la generazione viene inviata anche la bozza della risposta per un secondo controllo. Questi due controlli comportano elaborazioni aggiuntive rispetto alla generazione. Se il controllo non è disponibile o non consente il contenuto, la risposta non viene mostrata e non viene salvata.

Il codice registra eventi tecnici di sicurezza con identificativi, categoria e data, senza salvare il testo della domanda, i passaggi dei documenti o la risposta. La segnalazione di una risposta può registrare l'identificativo del messaggio. L'informativa attuale prevede una conservazione massima di 90 giorni per questi eventi: verificare che la cancellazione automatica sia effettivamente attiva e monitorata.

### 3.3 Suggerimenti per le schede pubbliche

Quando la funzione sarà autorizzata e attiva, al provider Anthropic potranno essere inviati:
- titolo del notebook;
- fino a 100 voci con nome visualizzato, tipo MIME e stato delle fonti.

Non vengono inviati i testi integrali delle fonti, la cronologia conversazionale o gli artefatti creati in NotebookLM. La generazione di suggerimenti è separata dal tutor AI Studio e richiede una propria scelta dell'utente.

**Protezione tecnica introdotta in Preview:** il backend restituisce nessun suggerimento salvo `ANTHROPIC_SUGGESTIONS_ENABLED=true`. La UI mostra il consenso soltanto se `NEXT_PUBLIC_ANTHROPIC_SUGGESTIONS_ENABLED=true`. Entrambe le variabili sono assenti/non abilitate nella configurazione di lavoro corrente; il backend resta quindi in default-deny anche se qualcuno invia direttamente una richiesta API con il flag client impostato.

**Consenso ancora da implementare prima di riattivare la funzione:** nel database DEV interrogato è presente la tabella di consenso test per Studio, ma non una tabella dedicata ai consensi per i suggerimenti di pubblicazione. Al momento la scelta di autorizzazione dei suggerimenti è gestita nell'interfaccia client e non costituisce ancora una prova persistente verificata dal backend. Prima di abilitare la funzione occorre implementare una registrazione server-side versionata, collegata all'account, con timestamp, informativa/versione, revoca e percorso genitoriale ove necessario; la route che invia dati ad Anthropic deve rifiutare la richiesta in assenza di tale prova.

## 4. Localizzazione e trasferimenti

- Il progetto Supabase DEV osservato è ospitato nella regione eu-west-1 (Irlanda).
- Le richieste Claude sono configurate con `inference_geo: "us"`; l'inferenza è quindi indirizzata a infrastruttura statunitense.
- La documentazione Anthropic distingue la geografia d'inferenza dalla Workspace Geo, che regola la localizzazione dei dati conservati a riposo. La documentazione consultata indica Workspace Geo US; il valore effettivo del workspace contrattuale deve essere verificato direttamente nella Console e nel contratto.
- Non presumere che una decisione di adeguatezza o il Data Privacy Framework si applichino alla specifica entità contrattuale senza verificarne l'identità e la partecipazione.
- Se si usano le SCC, completare una Transfer Impact Assessment: mappatura dei dati, paesi e destinatari, legge applicabile, accessi governativi, misure supplementari tecniche/organizzative/contrattuali e valutazione di efficacia.

**Documenti Anthropic da ottenere e archiviare:** conferma dell'ammissibilità contrattuale del cliente individuale italiano senza Partita IVA; Commercial Terms applicabili e prova dell'accettazione; entità controparte; DPA e SCC applicabili; sub-responsabili; Workspace Geo assegnata; istruzioni sui trasferimenti e misure supplementari. È stata inviata una richiesta a support@anthropic.com il 29 novembre 2026; la risposta è in attesa.

## 5. Conservazione

Secondo la policy commerciale Anthropic consultata:
- input e output API sono normalmente eliminati dal backend entro 30 giorni;
- se una conversazione viene segnalata dai sistemi automatici Trust & Safety per possibile violazione della Usage Policy, input e output possono essere conservati fino a 2 anni e i punteggi di classificazione Trust & Safety fino a 7 anni;
- si applicano ulteriori eccezioni per obblighi di legge e applicazione della Usage Policy.

Notebook Scuola non dispone di un accordo Zero Data Retention (ZDR). I dati conservati nel database privato di Notebook Scuola seguono una conservazione separata e non vengono cancellati automaticamente in virtù della cancellazione effettuata da Anthropic.

**Da definire:** tempi specifici e procedure per notebook, documenti sorgente, testo estratto, cronologia, consensi, ticket e log di sicurezza; cancellazione dell'account; backup; gestione delle richieste di accesso/cancellazione; prova dell'effettiva esecuzione dei job di pulizia.

## 6. Minori e sicurezza

Misure tecniche già presenti nel codice osservato:
- consenso genitoriale prima della creazione dell'account per il percorso under 14;
- verifica email per il percorso 14+;
- consenso Studio distinto; ulteriore autorizzazione del genitore per account con precedente percorso genitoriale;
- allow-list server-side degli account tester Preview, oltre al controllo del percorso di registrazione;
- limiti d'uso per utente e globali;
- classificazione di sicurezza prima della generazione e sulla bozza della risposta; comportamento fail-closed in caso di indisponibilità;
- istruzioni al tutor per rimanere nell'ambito didattico, non chiedere identificativi personali e indirizzare a un adulto/servizi di emergenza in caso di pericolo;
- segnalazione delle risposte e log di sicurezza senza memorizzazione del testo del prompt negli eventi.

Limiti e rischi residui:
- la data di nascita è autodichiarata e la verifica email dimostra il controllo della casella, non l'età;
- i filtri automatici non sono infallibili e possono avere falsi positivi o negativi;
- gli studenti potrebbero caricare documenti con dati personali, voti, informazioni sulla salute o dati di terzi;
- la risposta AI può essere inesatta o non adeguata e deve essere verificata;
- un consenso non elimina i rischi né sostituisce le valutazioni GDPR/contrattuali.

**Misure da valutare:** modalità d'età più affidabile e proporzionata; policy sui documenti ammessi; istruzioni visibili agli utenti; escalation e gestione dei report; revisione umana degli eventi pertinenti; controllo del rischio di prompt injection; test sistematici dei filtri; accesso limitato al personale; piano di risposta agli incidenti.

## 7. Necessità di DPIA e basi giuridiche

Questa bozza non conclude se una DPIA completa sia obbligatoria. Il Titolare deve svolgere e conservare uno screening documentato rispetto all'art. 35 GDPR e ai criteri/elenchi applicabili del Garante, valutando in particolare utenti minorenni, natura dei dati caricati, scala, sistematicità, tecnologie AI, possibili dati particolari e conseguenze per gli interessati.

Per ogni finalità vanno individuati e documentati base giuridica, necessità, proporzionalità, destinatari, tempi di conservazione, modalità di revoca e rapporto fra titolare e responsabili. Il consenso dell'utente non risolve da solo i profili di capacità del minore, la base giuridica degli altri trattamenti o il trasferimento internazionale.

## 8. Rischi preliminari e trattamenti di mitigazione

| Rischio | Misura presente | Attività ancora necessaria |
|---|---|---|
| Trasferimento di prompt e documenti estratti negli USA | Invio limitato agli estratti pertinenti; inference geo esplicita | DPA, SCC/adeguatezza, TIA e misure supplementari |
| Accesso AI di un utente non autorizzato | Autenticazione server-side, proprietà notebook, consenso versionato | Test di autorizzazione e revisione indipendente |
| Uso da parte di minori | Flusso genitoriale, consenso separato, allow-list tester Preview | Valutazione adeguatezza età e capacità contrattuale |
| Risposte pericolose o improprie | Classificazione input/output e fail-closed | Red-team, misurazione falsi negativi, escalation |
| Caricamento di dati sensibili o di terzi | Avvisi e limiti sui file | Policy esplicita, filtri/rimozione e training utenti |
| Conservazione eccessiva | Log sicurezza senza contenuti, retention prevista 90 giorni | Verificare job di purge e definire retention per ogni tabella |
| Accesso ai dati privati | Auth, query per owner, storage privato, RLS | Audit completo di RLS, storage policies, backup e incident response |

## 9. Gate di attivazione

Le seguenti condizioni devono essere soddisfatte prima di abilitare qualsiasi chiamata Anthropic proveniente dal sito:
1. risposta scritta Anthropic sull'ammissibilità dell'organizzazione individuale senza Partita IVA;
2. verifica dei Commercial Terms applicabili, della controparte contrattuale, DPA e SCC;
3. TIA/documentazione dei trasferimenti e misure supplementari, con Workspace Geo effettiva verificata;
4. valutazione DPIA screening e, se necessario, DPIA completa;
5. basi giuridiche, consensi, informative, conservazione e gestione diritti confermati;
6. revisione del percorso minori, delle restrizioni d'età e del contenuto dei documenti caricabili;
7. test di sicurezza e privacy su account adulti autorizzati e contenuti sintetici;
8. implementazione e test di un consenso persistente lato server per i suggerimenti di pubblicazione, con revoca e gestione dei minori;
9. approvazione operativa separata per Studio e per i suggerimenti pubblicazione.

**Stato operativo al 29 novembre 2026:** AI Studio disattivata tramite `STUDY_AI_ENABLED=false` e `STUDY_AI_DATA_PROCESSING_APPROVED=false` nel progetto DEV secondo l'impostazione comunicata dal gestore. La funzione dei suggerimenti è bloccata dal nuovo gate server-side default-deny. Nessuna di queste misure modifica il sito Production. La riattivazione non deve avvenire automaticamente alla ricezione della risposta Anthropic: i gate devono essere riesaminati uno per uno.

## 10. Evidenze da archiviare

- Email inviata ad Anthropic Support il 29 novembre 2026 e risposta ricevuta.
- Copia/versione dei Commercial Terms, del DPA e delle SCC effettivamente applicabili.
- Prova di Workspace Geo e documentazione Data Residency.
- Inventario dei sub-responsabili e contratti DPA di Supabase, Vercel, Resend e Google.
- Versione dell'informativa privacy/termini e dei moduli di consenso effettivamente distribuiti.
- Risultati dei test di accesso, consenso, revoca, age gate, sicurezza e cancellazione.
- Evidenza delle configurazioni DEV/Preview e conferma che Production resta separata.

---

**Proprietario della bozza:** Titolare di Notebook Scuola.  
**Revisione richiesta:** consulente privacy / legale prima di qualunque attivazione pubblica.
