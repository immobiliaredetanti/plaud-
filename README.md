# Plaud · Organizzazione registrazioni — Immobiliare De Tanti

Web app (React + Vite + Supabase) che organizza le registrazioni **Plaud**:
le classifica, applica il **semaforo dei 12 passaggi** (Sistema ForMulas) agli
appuntamenti, estrae **to-do e mail di riepilogo** dalle riunioni, costruisce le
**schede lead** degli acquirenti e le viste di **dashboard**.

> ⚠️ In questa fase l'app gira con **dati di esempio fittizi** (modalità DEMO).
> Collegando Supabase (e in seguito Plaud + Gmail) usa i dati reali.

---

## Avvio rapido

```bash
npm install
npm run dev          # http://localhost:5173  — parte in modalità DEMO
```

Per collegare Supabase:

```bash
cp .env.example .env
# compila VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
```

Nel pannello Supabase → SQL Editor esegui `supabase/schema.sql` (e, se vuoi,
`supabase/seed.sql`). Riavvia `npm run dev`: in alto a sinistra il badge passa
da **DEMO** a **SUPABASE**.

Build di produzione: `npm run build` → cartella `dist/` (deploy su Vercel/Netlify).

---

## Come è organizzato il codice

```
src/
  logic/            # cuore: classificazione e analisi (indipendenti dalla UI)
    constants.js    # categorie, 12 passaggi, team/agenti, utilità testo
    classify.js     # § 1  classificazione in 5 categorie (+ confidenza, revisione)
    semaforo.js     # § 3  semaforo 12 passaggi, agente, esito, follow-up
    riunione.js     # § 2  to-do + decisioni + mail di riepilogo
    profilazione.js # § 4  scheda acquirente + punteggio lead + messaggio
    aggregazione.js # § 3bis statistiche per agente
    pipeline.js     #      registrazione grezza → record elaborato
  lib/
    supabaseClient.js  # client Supabase (attivo solo se configurato)
    dataSource.js      # astrazione: Supabase o DEMO, trasparente per la UI
    demoData.js        # registrazioni fittizie di esempio
  views/            # § 5  le 5 viste della dashboard
    FeedView / RiunioniView / AcquisizioniView / LeadView / AgentiView
  components/ui.jsx # badge, semaforo, box copiabili
supabase/
  schema.sql        # tabelle Supabase
  seed.sql          # esempio di seed
```

La **logica di classificazione è deterministica e a regole** (parole/segnali
chiave presi dallo schema): trasparente, testabile e senza costi per-registrazione.
Ogni modulo espone un'interfaccia stabile pensata per essere **sostituita o
affiancata da un LLM** in futuro (basta cambiare l'implementazione interna
mantenendo l'output). La UI non cambia.

---

## Corrispondenza con lo schema

| Schema | Dove |
|---|---|
| 1. Classificazione (5 categorie, confidenza, revisione) | `logic/classify.js` → Feed |
| 2. Riunione → to-do + mail | `logic/riunione.js` → Riunioni |
| 3. Semaforo 12 passaggi (agente, esito, follow-up) | `logic/semaforo.js` → Acquisizioni/Vendite |
| 3bis. Aggregazione per agente | `logic/aggregazione.js` → Per agente |
| 4. Profilazione + ranking + messaggio | `logic/profilazione.js` → Lead |
| 5. Dashboard (5 viste) | `views/*` |

---

## Cosa manca per andare in produzione (§ 6)

- [x] Architettura web app (React + Vite + Supabase), deploy Vercel/Netlify
- [x] Storage: schema Supabase pronto (`supabase/schema.sql`)
- [~] **Connessione Plaud**: mapper (`src/lib/plaudMapper.js`) e importer
  (`scripts/importToSupabase.mjs`, `npm run import:plaud`) pronti. Manca solo
  collegare il connettore MCP Plaud su claude.ai e abilitarlo in chat →
  vedi **[docs/plaud-sync.md](docs/plaud-sync.md)**.
- [ ] **Connessione Gmail**: inviare davvero le mail di riepilogo riunione
  (oggi l'app le *genera* e le rende copiabili; l'invio va collegato a Gmail/API).
- [ ] **Elaborazione server-side (opzionale)**: spostare la pipeline in una edge
  function per persistere l'analisi nelle tabelle `analisi_*` e, se serve,
  passare a un LLM per la classificazione fine.

### Note sui trigger automatici
- La **mail di riepilogo riunione** (§ 2) è generata in automatico a fine
  elaborazione ed è già pronta con oggetto, corpo e destinatari suggeriti
  (i responsabili dei to-do). Manca solo l'aggancio all'invio Gmail.
- Il **follow-up consigliato** per i rimandi (§ 3) e il **messaggio post-call**
  per i lead (§ 4) sono generati e pronti da copiare/inviare.

---

> Prototipo per Immobiliare De Tanti. Tutti i dati mostrati in modalità DEMO
> sono **fittizi**.
