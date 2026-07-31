// Classificazione di una registrazione Plaud in UNA delle 5 categorie.
//
// Approccio: euristica a punteggio per parole/segnali chiave (deterministica,
// trasparente e testabile). È pensata per essere sostituita/affiancata in futuro
// da una chiamata LLM: l'interfaccia di ritorno resta la stessa (vedi classify()).

import { TEAM, normalize, countHits } from './constants.js'

// Segnali tipici per categoria (fonte: schema, sezione 1).
const SEGNALI = {
  acquisizione: [
    'sopralluogo', 'valutazione', 'valutare', 'mandato', 'incarico',
    'vuole vendere', 'vorrei vendere', 'mettere in vendita', 'mettere a reddito',
    'affittare', 'dare in affitto', 'proprietario', 'proprieta', 'metri quadri',
    'rendita', 'stima', 'prezzo di partenza', 'quanto vale',
  ],
  vendita: [
    'visita', 'far vedere', 'potenziale acquirente', 'compratore', 'acquirente',
    'proposta', 'trattativa', 'offerta', 'controproposta', 'rilancio',
    'caparra', 'compromesso', 'rogito', 'prezzo richiesto', 'sconto',
    'ci pensiamo', 'facciamo una proposta',
  ],
  profilazione: [
    'budget', 'mutuo', 'pre-approvato', 'preapprovato', 'cerco casa',
    'sto cercando', 'esigenze', 'che tipo di', 'quante camere', 'zona',
    'quartiere', 'liquidita', 'disponibilita', 'primo contatto', 'mi presento',
    'finanziamento', 'tempistiche', 'trilocale', 'bilocale', 'quadrilocale',
  ],
  riunione_team: [
    'riunione', 'organizziamo', 'organizzativo', 'agenda', 'settimana prossima',
    'assegniamo', 'chi si occupa', 'to do', 'to-do', 'obiettivi', 'fatturato',
    'strategia', 'planning', 'aggiornamento', 'punto della situazione',
  ],
  nota: [
    'promemoria', 'nota per me', 'ricordarmi', 'appunto', 'mi segno',
    'nota vocale', 'pensiero', 'ricordati', 'da fare:', 'idea:',
  ],
}

// Etichette che l'agente (o Plaud) mette nel titolo della registrazione:
// "Acquisizione Tremari…", "07-16 Prequalifica: Nadia…", "07-27 Riunione
// settimanale…". È il segnale più affidabile che abbiamo, perché è scritto da
// una persona che sapeva di cosa si trattava.
const SEGNALI_TITOLO = {
  acquisizione: ['acquisizione', 'incarico', 'sopralluogo', 'valutazione', 'mandato'],
  vendita: ['vendita', 'proposta', 'visita', 'trattativa', 'controproposta'],
  profilazione: ['profilazione', 'prequalifica', 'consultation', 'consultazione', 'consulenza'],
  riunione_team: ['riunione', 'meeting', 'panoramica', 'formazione', 'allineamento', 'briefing'],
  nota: ['nota', 'promemoria', 'appunto'],
}

/**
 * Categoria suggerita dal titolo: vince l'etichetta che compare per PRIMA.
 * I titoli sono composti come "<categoria> <soggetto> <descrizione>", e la
 * descrizione cita spesso altre categorie ("Acquisizione … Messa in Vendita"):
 * prendere la prima evita di farsi confondere dalla coda del titolo.
 * @returns {string|null}
 */
export function categoriaDaTitolo(titolo = '') {
  const norm = normalize(titolo)
  if (!norm) return null
  let vincente = null
  let minIdx = Infinity
  for (const [cat, parole] of Object.entries(SEGNALI_TITOLO)) {
    for (const p of parole) {
      const i = norm.indexOf(p)
      if (i !== -1 && i < minIdx) {
        minIdx = i
        vincente = cat
      }
    }
  }
  return vincente
}

// Conta quanti nomi del team compaiono nel testo (segnale forte di riunione).
function contaNomiTeam(normText) {
  return TEAM.filter((nome) => normText.includes(normalize(nome))).length
}

// Stima il numero di parole del testo (per distinguere il monologo breve = nota).
function wordCount(text = '') {
  const t = text.trim()
  return t ? t.split(/\s+/).length : 0
}

/**
 * Classifica una registrazione.
 * @param {{transcript?: string, summary?: string, speakers?: string[]}} rec
 * @returns {{categoria: string, confidenza: 'alta'|'media'|'bassa',
 *            partecipanti: string[], punteggi: object, da_rivedere: boolean}}
 */
export function classify(rec = {}) {
  const testo = [rec.summary, rec.transcript].filter(Boolean).join('\n')
  const norm = normalize(testo)
  const parole = wordCount(testo)
  const nomiTeam = contaNomiTeam(norm)
  const nSpeakers = Array.isArray(rec.speakers) ? rec.speakers.length : null

  // Punteggio base per categoria dai segnali testuali.
  const punteggi = {}
  for (const [cat, patterns] of Object.entries(SEGNALI)) {
    punteggi[cat] = countHits(norm, patterns).hits
  }

  // Bonus contestuali.
  // Riunione: più nomi del team citati e/o più speaker interni.
  if (nomiTeam >= 2) punteggi.riunione_team += nomiTeam
  if (nSpeakers != null && nSpeakers >= 3) punteggi.riunione_team += 2

  // Nota: monologo breve senza altri segnali forti.
  const altriSegnali = punteggi.acquisizione + punteggi.vendita + punteggi.profilazione
  if (parole > 0 && parole < 60 && altriSegnali <= 1 && (nSpeakers == null || nSpeakers <= 1)) {
    punteggi.nota += 3
  }

  // L'etichetta nel titolo pesa più di qualsiasi segnale testuale: il lessico
  // immobiliare è quasi identico tra le categorie (una riunione parla di
  // incarichi e proposte, una profilazione descrive l'immobile in vendita),
  // quindi da solo il corpo del testo sbaglia spesso categoria.
  const catTitolo = categoriaDaTitolo(rec.titolo)
  if (catTitolo) punteggi[catTitolo] += 4

  // Vendita vs acquisizione: la parola "proposta/trattativa" pesa verso vendita,
  // "mandato/sopralluogo" verso acquisizione (già nei segnali, qui solo tie-break).
  // A parità di punteggio vince la categoria del titolo: senza questo tie-break
  // decideva l'ordine di dichiarazione delle chiavi, cioè il caso.
  const ordine = Object.entries(punteggi).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1]
    if (a[0] === catTitolo) return -1
    if (b[0] === catTitolo) return 1
    return 0
  })
  let [categoria, top] = ordine[0]
  const second = ordine[1] ? ordine[1][1] : 0

  // Nessun segnale rilevante → default nota con bassa confidenza.
  if (top === 0) {
    return {
      categoria: 'nota',
      confidenza: 'bassa',
      partecipanti: estraiPartecipanti(testo, rec),
      punteggi,
      da_rivedere: true,
    }
  }

  // Confidenza in base al distacco dal secondo classificato e al valore assoluto.
  const distacco = top - second
  let confidenza
  if (top >= 3 && distacco >= 2) confidenza = 'alta'
  else if (top >= 2 && distacco >= 1) confidenza = 'media'
  else confidenza = 'bassa'

  // Titolo e corpo d'accordo → alziamo la confidenza; in disaccordo la
  // abbassiamo, perché uno dei due segnali sta sbagliando.
  if (catTitolo) {
    if (categoria === catTitolo && confidenza === 'bassa') confidenza = 'media'
    else if (categoria !== catTitolo && confidenza === 'alta') confidenza = 'media'
  }

  // Senza trascrizione abbiamo solo il summary, che descrive l'incontro invece
  // di riportarlo: non basta per un'analisi automatica (il semaforo dei 12
  // passaggi cerca frasi realmente pronunciate). Mai confidenza alta.
  const paroleTrascrizione = wordCount(rec.transcript || '')
  if (paroleTrascrizione === 0 && confidenza === 'alta') confidenza = 'media'

  return {
    categoria,
    confidenza,
    partecipanti: estraiPartecipanti(testo, rec),
    punteggi,
    da_rivedere: confidenza === 'bassa',
  }
}

// Estrae i partecipanti: nomi del team citati + eventuali "Sig./Sig.ra Cognome".
export function estraiPartecipanti(testo = '', rec = {}) {
  const set = new Set()
  const norm = normalize(testo)
  for (const nome of TEAM) {
    if (norm.includes(normalize(nome))) set.add(nome)
  }
  // Pattern "Sig. Rossi", "Signora Bianchi", "Sig.ra Verdi".
  //
  // Due forme separate, di proposito: nell'abbreviazione il punto fa parte del
  // titolo ("Sig. Rossi"), nella parola intera un punto subito dopo chiude la
  // frase e quello che segue NON è un cognome. Ammettere il punto in entrambi i
  // casi faceva leggere "…affittata, signora. Cari saluti" come "signora Cari".
  // Niente flag `i`: il cognome DEVE iniziare per maiuscola, altrimenti
  // "…alla signora non interessa" diventa il partecipante "signora non".
  const re = /\b(?:([Ss]ig\.(?:ra)?|[Ss]igg\.)\s*([A-ZÀ-Ú][a-zà-ù']+)|([Ss]ignor[ae]?)\s+([A-ZÀ-Ú][a-zà-ù']+))/g
  let m
  while ((m = re.exec(testo)) !== null) {
    const titolo = m[1] || m[3]
    const cognome = m[2] || m[4]
    set.add(`${titolo} ${cognome}`.replace(/\s+/g, ' ').trim())
  }
  // Speaker espliciti dal diarization di Plaud, se etichettati con nomi.
  if (Array.isArray(rec.speakers)) {
    for (const s of rec.speakers) {
      if (typeof s === 'string' && /^[A-ZÀ-Ú]/.test(s) && !/^speaker/i.test(s)) {
        set.add(s)
      }
    }
  }
  return [...set]
}
