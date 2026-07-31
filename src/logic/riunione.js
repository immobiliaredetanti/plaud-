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

// Le trascrizioni Plaud sono prefissate con lo speaker ("Speaker 2: ...").
// Nel testo di un to-do il prefisso è rumore.
function togliSpeaker(frase = '') {
  return frase.replace(/^\s*Speaker\s*\d+\s*:\s*/i, '').trim()
}

// --- To-do dalle note Plaud ---
//
// Le note AI di Plaud contengono già una lista di azioni curata, sotto
// intestazioni tipo "Prossime disposizioni", "Action Items" o "To-Do List",
// scritta come checkbox markdown. È molto più affidabile di qualsiasi euristica
// sul parlato: la usiamo quando c'è, e tornaamo all'euristica solo se manca.
const RE_CHECKBOX = /^\s*[-*]\s*\[\s*\]\s*(.+?)\s*$/
// Intestazione con il proprietario delle azioni che seguono: "**@Sara**", "@Agenzia".
const RE_OWNER = /^\s*\*{0,2}@([A-Za-zÀ-ù][\wÀ-ù' ]{0,40}?)\*{0,2}\s*$/

// Scadenza in coda alla riga, come la scrive Plaud: "… - [Entro il 7 agosto]".
function staccaScadenza(testo) {
  const m = testo.match(/\s*[-–—]\s*\[([^\]]+)\]\s*$/)
  if (!m) return { cosa: testo, scadenza: null }
  const val = m[1].trim()
  const vuota = /^(tbd|n\/?d|da definire)$/i.test(val)
  return { cosa: testo.slice(0, m.index).trim(), scadenza: vuota ? null : val }
}

export function todoDaNote(summary = '') {
  if (!summary) return []
  const out = []
  let owner = null
  for (const riga of String(summary).split('\n')) {
    const mOwner = riga.match(RE_OWNER)
    if (mOwner) {
      owner = mOwner[1].trim()
      continue
    }
    // Un'intestazione di sezione azzera il proprietario corrente.
    if (/^\s*#{1,6}\s/.test(riga)) {
      owner = null
      continue
    }
    const mBox = riga.match(RE_CHECKBOX)
    if (!mBox) continue

    const { cosa, scadenza } = staccaScadenza(mBox[1])
    if (!cosa) continue
    // Il responsabile: prima il nome del team citato nell'azione, poi
    // l'intestazione @Proprietario, altrimenti resta da assegnare.
    const dalTesto = responsabileInFrase(cosa)
    const dallOwner = owner && TEAM.find((n) => normalize(owner).includes(normalize(n)))
    out.push({
      cosa,
      responsabile: dalTesto || dallOwner || owner || 'da assegnare',
      scadenza: scadenza || scadenzaInFrase(cosa) || 'da definire',
    })
  }
  return out
}

/**
 * Estrae la struttura di una riunione.
 * @returns oggetto conforme allo schema sezione 2.
 */
export function estraiRiunione(rec = {}, partecipanti = []) {
  const testo = rec.transcript || rec.summary || ''
  const listaFrasi = frasi(testo)

  const argomenti = []
  const decisioni = []
  const todoParlato = []

  for (const f of listaFrasi) {
    const norm = normalize(f)
    if (haMarker(norm, MARK_TODO)) {
      const cosa = togliSpeaker(f)
      if (cosa) {
        todoParlato.push({
          cosa,
          responsabile: responsabileInFrase(f) || 'da assegnare',
          scadenza: scadenzaInFrase(f) || 'da definire',
        })
      }
    } else if (haMarker(norm, MARK_DECISIONE)) {
      decisioni.push(togliSpeaker(f))
    } else if (haMarker(norm, MARK_ARGOMENTO)) {
      argomenti.push(togliSpeaker(f))
    }
  }

  // La lista curata di Plaud vince sull'euristica sul parlato: quest'ultima
  // raccoglie frasi di conversazione ("Bisogna aspettare il perito") che non
  // sono azioni assegnabili.
  const todoNote = todoDaNote(rec.summary)
  const to_do = todoNote.length ? todoNote : todoParlato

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
