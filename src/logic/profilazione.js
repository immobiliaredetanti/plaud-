// Profilazione acquirente → scheda + punteggio lead + messaggio post-call.
// Fonte: schema, sezione 4.

import { normalize, countHits } from './constants.js'

const RE_BUDGET = /(\d{2,3}(?:[.\s]?\d{3})+|\d{3,4}\s?k|\d(?:[.,]\d)?\s?(?:mln|milion[ei]))\s*(?:euro|€)?/i

function estraiBudget(testo) {
  const m = testo.match(RE_BUDGET)
  return m ? m[0].trim() : null
}

const SEG = {
  mutuoApprovato: ['mutuo gia approvato', 'pre-approvato', 'preapprovato', 'delibera del mutuo', 'mutuo deliberato'],
  mutuoNecessario: ['mi serve il mutuo', 'devo chiedere il mutuo', 'dipende dal mutuo', 'accendere un mutuo',
    'farei un mutuo', 'faccio un mutuo', 'un mutuo di', 'mi pago il mutuo', 'chiedere un mutuo', 'con il mutuo'],
  liquidita: ['pago in contanti', 'ho la liquidita', 'senza mutuo', 'disponibilita immediata', 'ho i soldi',
    'soldino da parte', 'qualche soldino', 'ho una base di', 'ho dei risparmi', 'risparmi da parte', 'ho da parte'],
  garante: ['garante', 'fa da garante', 'intestato a', 'cointestato'],
  decideSolo: ['decido io', 'sono io che decido', 'da solo', 'da sola'],
  decideCoppia: ['con mia moglie', 'con mio marito', 'ne parlo con mia', 'decidiamo insieme', 'con il mio compagno', 'con la mia compagna'],
  decideFamiglia: ['con la famiglia', 'con i miei', 'ne parlo con i figli', 'con i genitori',
    'con mia figlia', 'con mio figlio', 'con la figlia', 'con il figlio', 'intestato a mia figlia', 'decide con'],
  urgenza: ['ho fretta', 'entro pochi mesi', 'il prima possibile', 'devo trasferirmi', 'urgente', 'a breve', 'stop affitto', 'aumentato l affitto'],
  zona: ['zona', 'quartiere', 'vicino a', 'preferirei in', 'cerco in'],
}

// Estrae il nome del cliente da: riga "Cliente: X" della nota Plaud, titolo
// della registrazione (ripulito da parole chiave/date), o partecipante non agente.
function estraiCliente(rec, partecipanti) {
  const note = rec.summary || ''
  const mNota = note.match(/cliente\s*:\s*([A-ZÀ-Ú][\wà-ù'’]+(?:\s+[A-ZÀ-Ú][\wà-ù'’]+){0,2})/i)
  if (mNota) return mNota[1].trim()

  const titolo = rec.titolo || ''
  if (titolo && !/^\d{4}-\d{2}-\d{2}/.test(titolo)) {
    const pulito = titolo
      .replace(/\b(profilazione|acquisizione|vendita|visita|prequalifica|incarico|si\s+incarico)\b/gi, '')
      .replace(/\d{1,4}[-:/. ]?\d{0,2}[-:/. ]?\d{0,4}(\s+\d{1,2}:\d{2}(:\d{2})?)?/g, '')
      .replace(/[.\-·]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    const parole = pulito.split(' ').filter((w) => /^[A-Za-zÀ-ù'’]{2,}$/.test(w))
    if (parole.length) return parole.slice(0, 3).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
  }

  const nonAgente = partecipanti.find((p) => /sig/i.test(p)) || partecipanti[0]
  return nonAgente || 'Cliente'
}

/**
 * Costruisce la scheda di profilazione.
 * @returns oggetto conforme allo schema sezione 4.
 */
export function profila(rec = {}, partecipanti = []) {
  const testo = [rec.summary, rec.transcript].filter(Boolean).join('\n')
  const norm = normalize(testo)

  const budget = estraiBudget(testo)
  const mutuoApprovato = countHits(norm, SEG.mutuoApprovato).hits > 0
  const mutuoNecessario = countHits(norm, SEG.mutuoNecessario).hits > 0
  const liquidita = countHits(norm, SEG.liquidita).hits > 0
  const garante = countHits(norm, SEG.garante).hits > 0
  const urgenza = countHits(norm, SEG.urgenza).hits > 0

  let potere_decisionale = 'non chiaro'
  if (countHits(norm, SEG.decideSolo).hits) potere_decisionale = 'decide da solo'
  else if (countHits(norm, SEG.decideCoppia).hits) potere_decisionale = 'decide con coniuge/compagno'
  else if (countHits(norm, SEG.decideFamiglia).hits) potere_decisionale = 'decide con la famiglia'

  const potere_economico = [
    budget ? `Budget indicato: ${budget}` : 'Budget non dichiarato',
    mutuoApprovato ? 'mutuo già pre-approvato' : null,
    liquidita ? 'dispone di liquidità/risparmi propri' : null,
    garante ? 'con garante / intestazione a terzi' : null,
  ].filter(Boolean).join(', ')

  const finanziabilita = mutuoApprovato
    ? 'Alta – mutuo già deliberato/pre-approvato'
    : liquidita && !mutuoNecessario
      ? 'Alta – acquisto in liquidità'
      : liquidita && mutuoNecessario
        ? 'Media – parte in liquidità/risparmi + mutuo da ottenere' + (garante ? ' (con garante)' : '')
        : mutuoNecessario
          ? 'Da verificare – acquisto subordinato all\'ottenimento del mutuo' + (garante ? ' (con garante)' : '')
          : 'Non emersa chiaramente'

  const cliente = rec.cliente || estraiCliente(rec, partecipanti)

  const scheda = {
    recording_id: rec.recording_id || rec.id,
    cliente,
    data: rec.data,
    potere_economico,
    potere_decisionale,
    situazione_problema: estraiSituazione(testo) || 'Motivo della ricerca non esplicitato.',
    finanziabilita,
    altri_segnali_utili: altriSegnali(norm, urgenza),
    punteggio_lead: 0,
    messaggio_post_call: '',
  }

  scheda.punteggio_lead = punteggioLead({ budget, mutuoApprovato, liquidita, mutuoNecessario, potere_decisionale, urgenza })
  scheda.messaggio_post_call = messaggioPostCall(scheda, { urgenza, budget })
  return scheda
}

function estraiSituazione(testo) {
  // Termina la frase su .!? seguiti da spazio o fine (così non spezza "200.000").
  const m = testo.match(/(cerco|sto cercando|vorrei|ho bisogno di|mi serve).*?[.!?](?=\s|$)/i)
  return m ? m[0].trim() : null
}

function altriSegnali(norm, urgenza) {
  const parti = []
  if (urgenza) parti.push('tempistiche strette')
  if (countHits(norm, SEG.zona).hits) parti.push('ha indicato una zona preferita')
  return parti.join('; ') || 'nessun segnale aggiuntivo rilevante'
}

// Punteggio lead 1-10 (schema sezione 4): pesa capacità economica,
// finanziabilità, chiarezza decisionale e urgenza.
function punteggioLead({ budget, mutuoApprovato, liquidita, mutuoNecessario, potere_decisionale, urgenza }) {
  let p = 3
  if (budget) p += 2
  if (mutuoApprovato || liquidita) p += 3
  else if (mutuoNecessario) p += 1
  if (potere_decisionale !== 'non chiaro') p += 1
  if (urgenza) p += 1
  return Math.max(1, Math.min(10, p))
}

// Messaggio informale post-call, con riferimento a 1-2 cose dette + CTA leggera.
function messaggioPostCall(scheda, { urgenza, budget }) {
  const nome = /sig/i.test(scheda.cliente) ? scheda.cliente : `Ciao ${scheda.cliente}`
  const riferimenti = []
  if (budget) riferimenti.push(`abbiamo parlato di un budget intorno a ${budget}`)
  if (scheda.potere_decisionale.startsWith('decide con')) riferimenti.push(`so che la scelta la farete insieme`)
  if (urgenza) riferimenti.push(`ho presente che avete tempistiche abbastanza strette`)
  const rif = riferimenti.slice(0, 2).join(' e ') || 'è stato un piacere sentirci'
  return `${nome}, grazie per la chiacchierata di oggi — ${rif}. Nei prossimi giorni ti mando un paio di soluzioni in linea con quello che cerchi. Se intanto ti viene in mente qualcosa scrivimi pure!`
}

// Ordina le profilazioni per punteggio decrescente (scaletta lead, schema sez. 4).
export function scalettaLead(schede = []) {
  return [...schede].sort((a, b) => b.punteggio_lead - a.punteggio_lead)
}
