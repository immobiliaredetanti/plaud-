// Pipeline di elaborazione: da una registrazione grezza a un record completo.
// Collega classificazione → analisi specifica per categoria.

import { classify } from './classify.js'
import { analizzaAppuntamento } from './semaforo.js'
import { estraiRiunione, generaMailRiepilogo } from './riunione.js'
import { profila } from './profilazione.js'

/**
 * Elabora una singola registrazione Plaud.
 * @param {object} rec  { recording_id/id, data, transcript, summary, speakers, agente?, cliente? }
 * @returns {object} record arricchito con classificazione e analisi di categoria.
 */
export function elabora(rec = {}) {
  const cls = classify(rec)
  const base = {
    recording_id: rec.recording_id || rec.id,
    data: rec.data,
    titolo: rec.titolo || null,
    categoria: cls.categoria,
    confidenza: cls.confidenza,
    partecipanti: cls.partecipanti,
    da_rivedere: cls.da_rivedere,
    stato_elaborazione: cls.da_rivedere ? 'da_rivedere' : 'elaborato',
    transcript: rec.transcript || '',
    summary: rec.summary || '',
  }

  // Confidenza bassa → segnalata per revisione, niente elaborazione automatica oltre.
  if (cls.da_rivedere) {
    return { ...base, analisi: null }
  }

  const recCat = { ...rec, categoria: cls.categoria }

  if (cls.categoria === 'acquisizione' || cls.categoria === 'vendita') {
    return { ...base, analisi: analizzaAppuntamento(recCat, cls.partecipanti) }
  }
  if (cls.categoria === 'riunione_team') {
    const riunione = estraiRiunione(recCat, cls.partecipanti)
    return { ...base, analisi: riunione, mail: generaMailRiepilogo(riunione) }
  }
  if (cls.categoria === 'profilazione') {
    return { ...base, analisi: profila(recCat, cls.partecipanti) }
  }
  // nota
  return { ...base, analisi: null }
}

export function elaboraTutte(recordings = []) {
  return recordings.map(elabora)
}
