// Riunione team → estrazione argomenti/decisioni/to-do + mail di riepilogo.
// Fonte: schema, sezione 2.

import { TEAM, normalize } from './constants.js'

// Divide il testo in frasi grezze.
function frasi(testo = '') {
  return testo
    .replace(/\n+/g, '. ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

// Trova il responsabile citato in una frase (primo nome del team presente).
function responsabileInFrase(frase) {
  const norm = normalize(frase)
  return TEAM.find((n) => norm.includes(normalize(n))) || null
}

// Estrae una scadenza grezza da una frase, se presente.
const SCADENZA_RE = /(entro (?:il )?[^,.;]+|(?:lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica)[^,.;]*|prossima settimana|domani|questa settimana|fine mese|(?:\d{1,2}[\/-]\d{1,2}(?:[\/-]\d{2,4})?))/i

function scadenzaInFrase(frase) {
  const m = frase.match(SCADENZA_RE)
  return m ? m[1].trim() : null
}

const MARK_TODO = ['bisogna', 'dobbiamo', 'deve', 'devi', 'si occupa', 'ci pensa', 'prepara', 'contatta', 'chiama', 'manda', 'invia', 'verifica', 'organizza', 'fissa', 'ricorda di', 'to do', 'to-do', 'da fare']
const MARK_DECISIONE = ['abbiamo deciso', 'decidiamo', 'si e deciso', 'concordiamo', 'abbiamo concordato', 'la decisione e', 'facciamo cosi', 'ok per']
const MARK_ARGOMENTO = ['parliamo di', 'punto su', 'riguardo a', 'per quanto riguarda', 'sul tema', 'discutiamo']

function haMarker(norm, markers) {
  return markers.some((m) => norm.includes(m))
}

/**
 * Estrae la struttura di una riunione.
 * @returns oggetto conforme allo schema sezione 2.
 */
export function estraiRiunione(rec = {}, partecipanti = []) {
  // Le azioni/decisioni si estraggono dalla trascrizione (il summary è descrittivo).
  const testo = rec.transcript || rec.summary || ''
  const listaFrasi = frasi(testo)

  const argomenti = []
  const decisioni = []
  const to_do = []

  for (const f of listaFrasi) {
    const norm = normalize(f)
    if (haMarker(norm, MARK_TODO)) {
      to_do.push({
        cosa: f,
        responsabile: responsabileInFrase(f) || 'da assegnare',
        scadenza: scadenzaInFrase(f) || 'da definire',
      })
    } else if (haMarker(norm, MARK_DECISIONE)) {
      decisioni.push(f)
    } else if (haMarker(norm, MARK_ARGOMENTO)) {
      argomenti.push(f)
    }
  }

  return {
    recording_id: rec.recording_id || rec.id,
    data: rec.data,
    partecipanti: partecipanti.length ? partecipanti : TEAM.filter((n) => normalize(testo).includes(normalize(n))),
    argomenti,
    decisioni,
    to_do,
  }
}

/**
 * Genera oggetto + corpo (testo semplice e HTML) della mail di riepilogo.
 * Trigger automatico previsto a fine elaborazione (schema sezione 2).
 */
export function generaMailRiepilogo(riunione) {
  const data = riunione.data || 'senza data'
  const oggetto = `Riepilogo riunione ${data}`

  const righeDecisioni = riunione.decisioni.length
    ? riunione.decisioni.map((d) => `- ${d}`).join('\n')
    : '- (nessuna decisione registrata)'

  const righeTodo = riunione.to_do.length
    ? riunione.to_do.map((t) => `- ${t.cosa} — Responsabile: ${t.responsabile} — Scadenza: ${t.scadenza}`).join('\n')
    : '- (nessun to-do registrato)'

  const corpo = [
    `Riepilogo della riunione del ${data}.`,
    `Partecipanti: ${riunione.partecipanti.join(', ') || 'n/d'}`,
    '',
    'Decisioni prese:',
    righeDecisioni,
    '',
    'To-do:',
    righeTodo,
  ].join('\n')

  const corpoHtml = `
    <h2>Riepilogo riunione ${data}</h2>
    <p><strong>Partecipanti:</strong> ${riunione.partecipanti.join(', ') || 'n/d'}</p>
    <h3>Decisioni prese</h3>
    <ul>${riunione.decisioni.map((d) => `<li>${d}</li>`).join('') || '<li>—</li>'}</ul>
    <h3>To-do</h3>
    <table border="1" cellpadding="6" cellspacing="0">
      <thead><tr><th>Cosa</th><th>Responsabile</th><th>Scadenza</th></tr></thead>
      <tbody>
        ${riunione.to_do.map((t) => `<tr><td>${t.cosa}</td><td>${t.responsabile}</td><td>${t.scadenza}</td></tr>`).join('') || '<tr><td colspan="3">—</td></tr>'}
      </tbody>
    </table>`.trim()

  // Destinatari suggeriti: i responsabili dei to-do (o tutto il team).
  const destinatari = [...new Set(riunione.to_do.map((t) => t.responsabile).filter((r) => r && r !== 'da assegnare'))]

  return { oggetto, corpo, corpoHtml, destinatari }
}
