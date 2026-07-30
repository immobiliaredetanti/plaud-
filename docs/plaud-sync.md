# Collegamento Plaud → Supabase (via MCP)

I connettori MCP (come **Plaud**) vivono su claude.ai e **non** sono chiamabili
dalla web app nel browser. Il flusso corretto è quindi:

```
Plaud  ──(MCP: list_files / get_transcript / get_note)──►  Claude
                                                             │  map (src/lib/plaudMapper.js)
                                                             ▼
                                              Supabase.recordings  ──►  web app
```

Claude legge le registrazioni da Plaud, le mappa sul nostro schema e le scrive
su Supabase. La web app le legge da Supabase come già fa in modalità `supabase`.

## Passo 1 — collegare il connettore Plaud (una tantum, lato utente)

Questo passaggio richiede **te**: Claude non può installare/autenticare un
connettore al posto tuo.

1. Su **claude.ai** → impostazioni → **Connettori** → cerca **Plaud** → collega
   e autorizza l'accesso alle tue registrazioni.
2. In **questa** chat, abilita il connettore Plaud tra gli strumenti attivi
   (deve risultare *enabled in chat*, non solo connesso).

Strumenti esposti dal connettore Plaud:
`get_current_user`, `list_files`, `get_file`, `get_note`, `get_transcript`.

## Passo 2 — estrazione (Claude, in sessione)

Con Plaud attivo, Claude:
1. `list_files` per elencare le registrazioni (eventualmente filtrando per data);
2. per ciascuna, `get_transcript` (+ `get_note` per il summary);
3. costruisce un batch grezzo e lo salva in un JSON, es. `plaud-dump.json`:

```json
[
  { "file": { "id": "…", "name": "…", "created_at": "…" },
    "transcript": { "segments": [{ "speaker": "…", "text": "…" }] },
    "note": { "summary": "…" } }
]
```

Il mapping dei campi è tollerante agli alias (vedi `src/lib/plaudMapper.js`):
non serve che il formato Plaud coincida esattamente.

## Passo 3 — import su Supabase

```bash
cp .env.example .env   # compila SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY
npm run import:plaud plaud-dump.json
```

Lo script mappa (se necessario) e fa **upsert** su `recordings` (chiave `id`,
prefisso `plaud_`): rieseguirlo non crea duplicati. La classificazione e le
analisi restano lato app (`src/logic/*`), quindi le nuove registrazioni
compaiono già categorizzate al reload.

## Sincronizzazione automatica (opzionale)

Per non farlo a mano si può creare una **Routine** che, a intervalli, apra una
sessione con Plaud attivo, esegua i passi 2–3 sulle registrazioni nuove e
scriva su Supabase. Richiede il grant del connettore Plaud e le chiavi Supabase
sulla Routine. Da valutare dopo aver verificato il flusso manuale.

## Sicurezza

- La **service role key** bypassa le RLS: solo lato server/CLI, mai nel frontend
  né nel repo (è in `.gitignore` tramite `.env`).
- Il frontend usa solo la **anon key** in sola lettura (con RLS attive su Supabase).
