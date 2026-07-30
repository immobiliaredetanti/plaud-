# Sync Plaud → `src/data/plaudReal.json`

Estrazione delle registrazioni Plaud reali (via connettore MCP) e mappatura sul
formato riga `recordings` atteso da `src/logic/pipeline.js`.

## Come funziona

1. I dati grezzi di ogni registrazione stanno in `raw/<prefisso-id>.json`, nella
   stessa forma restituita da `get_file` (campi `source_list` / `note_list`).
2. `node .sync/build.mjs` li mappa con **il mapper vero del progetto**
   (`src/lib/plaudMapper.js` → `mapFromGetFile`) e riscrive
   `src/data/plaudReal.json`, ordinato dalla più recente.
3. Lo script stampa anche come `logic/pipeline.js` classifica ogni riga, utile
   per controllare la qualità della classificazione.

Rilanciare il sync dopo aver aggiunto un file in `raw/`:

```
node .sync/build.mjs
```

## Registrazioni incluse (10, luglio 2026)

| Data | Registrazione | Tipo atteso |
|---|---|---|
| 2026-07-30 | Acquisizione Nuova Olonio (Sara) | acquisizione |
| 2026-07-29 | Acquisizione Gianpietro Piantanida | acquisizione |
| 2026-07-29 | Profilazione Marta Cerri | profilazione |
| 2026-07-27 | Riunione settimanale (incarichi, rogiti, Gyres) | riunione_team |
| 2026-07-22 | Panoramica funzionalità Gyres | riunione_team |
| 2026-07-17 | Acquisizione Michel Tremari | acquisizione |
| 2026-07-16 | Consultation Manuela e Andrea (Montespluga) | profilazione |
| 2026-07-16 | Prequalifica Nadia e Arianna | profilazione |
| 2026-07-15 | Proposta vendita Via Piranesi | vendita |
| 2026-07-06 | Riunione settimanale (pratiche, mutui, marketing) | riunione_team |

Sono state escluse le registrazioni di pochi secondi (test del dispositivo) e
quelle senza titolo/contenuto significativo.

## Limiti noti di questa estrazione

- **Trascrizioni parziali.** Le registrazioni lunghe sono paginate dal
  connettore: per quelle segnate con `_transcript_parziale` nel file grezzo è
  stata salvata solo la prima parte della trascrizione (il campo indica quante
  utterance su quante). Il `summary` è invece sempre completo.
  `6d6fb391` (Gyres) ha solo il summary, nessuna trascrizione.
- **`speakers` sempre vuoto.** Plaud etichetta gli interlocutori come
  "Speaker 1/2/3": il mapper li scarta di proposito perché non sono nomi reali
  (`speakerReale()`). Si perde però il *numero* di interlocutori, che
  `classify()` userebbe come segnale per le riunioni (`nSpeakers >= 3`).
- **`agente` e `cliente` sono `null`**, come previsto dal mapper: Plaud non li
  conosce e vanno dedotti dalla pipeline o compilati a mano.
- **`audio_url` non salvato.** Le presigned URL di Plaud scadono in 24h, quindi
  metterle nel bundle non ha senso.
- **Dati personali.** Nella registrazione `a5354ef8` sono stati rimossi numero
  di telefono, email e civico della venditrice: non servono alla pipeline.

## Qualità della classificazione (output di `build.mjs`)

L'euristica a parole chiave di `logic/classify.js` sbaglia su più della metà
delle registrazioni reali, perché il testo immobiliare condivide lo stesso
lessico tra le categorie. Confronto tra categoria attesa e ottenuta:

| Registrazione | Attesa | Ottenuta | |
|---|---|---|---|
| Sara Nuova Olonio | acquisizione | acquisizione (media) | ok |
| Piantanida | acquisizione | profilazione (media) | errata |
| Marta Cerri | profilazione | acquisizione (bassa) | errata |
| Riunione 07-27 | riunione_team | riunione_team (media) | ok |
| Gyres 07-22 | riunione_team | acquisizione (alta) | errata |
| Michel Tremari | acquisizione | acquisizione (bassa) | ok, da rivedere |
| Manuela e Andrea | profilazione | acquisizione (bassa) | errata |
| Nadia e Arianna | profilazione | profilazione (alta) | ok |
| Via Piranesi | vendita | vendita (bassa) | ok, da rivedere |
| Riunione 07-06 | riunione_team | acquisizione (bassa) | errata |

Cause principali:

1. **Il titolo non viene classificato.** `classify()` guarda solo
   `summary + transcript`, mentre i titoli Plaud contengono spesso l'etichetta
   giusta ("Acquisizione…", "Prequalifica…", "Riunione settimanale…"). È il
   segnale più forte disponibile e viene ignorato.
2. **I summary delle riunioni parlano di incarichi e proposte**, quindi
   attivano i segnali `acquisizione`/`vendita`. Il caso peggiore è Gyres 07-22,
   classificato `acquisizione` con confidenza **alta**: non viene segnalato come
   `da_rivedere` e quindi passa per un appuntamento vero, con tanto di analisi
   dei 12 passaggi priva di senso.
3. **Le profilazioni parlano di vendita e mandati** perché l'agente descrive
   l'immobile, e i segnali `acquisizione` prevalgono.

Sistemare `classify.js` (dare peso al titolo, aumentare i segnali di riunione,
non assegnare confidenza alta senza trascrizione) è un intervento sulla logica
dell'app, fuori dallo scopo di questo sync: i dati qui sono fedeli a Plaud.
