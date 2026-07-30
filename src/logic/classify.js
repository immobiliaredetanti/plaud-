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

  // Vendita vs acquisizione: la parola "proposta/trattativa" pesa verso vendita,
  // "mandato/sopralluogo" verso acquisizione (già nei segnali, qui solo tie-break).
  const ordine = Object.entries(punteggi).sort((a, b) => b[1] - a[1])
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
  const re = /\b(sig(?:\.|nor[ae]?)?\.?\s+[A-ZÀ-Ú][a-zà-ù]+)/g
  let m
  while ((m = re.exec(testo)) !== null) {
    set.add(m[1].replace(/\s+/g, ' ').trim())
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
