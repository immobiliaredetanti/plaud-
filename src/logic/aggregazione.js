// Aggregazione per agente dei semafori 12 passaggi. Fonte: schema, sezione 3bis.

import { PASSAGGI } from './constants.js'

/**
 * Calcola le statistiche di un agente su un insieme di appuntamenti analizzati.
 * @param {string} agente
 * @param {Array} analisi  elenco di oggetti prodotti da analizzaAppuntamento()
 * @param {string} periodo etichetta libera (es. "luglio 2026")
 */
export function statsAgente(agente, analisi, periodo = '') {
  // Solo gli appuntamenti attribuiti a questo agente con confidenza non bassa.
  const suoi = analisi.filter((a) => a.agente === agente && a.agente_confidenza !== 'bassa')
  const n = suoi.length
  if (n === 0) {
    return { agente, periodo, n_appuntamenti: 0, media_verdi: 0, media_gialli: 0, media_rossi: 0, passaggi_critici: [], tasso_incarico_proposta: 'nessun dato' }
  }

  const somma = suoi.reduce(
    (acc, a) => {
      acc.verdi += a.conteggio.verdi
      acc.gialli += a.conteggio.gialli
      acc.rossi += a.conteggio.rossi
      return acc
    },
    { verdi: 0, gialli: 0, rossi: 0 }
  )

  // Frequenza rosso/giallo per singolo passaggio → passaggi critici.
  const freq = PASSAGGI.map((p) => ({ n: p.n, nome: p.nome, rosso: 0, giallo: 0 }))
  for (const a of suoi) {
    for (const pass of a.passaggi) {
      const f = freq[pass.n - 1]
      if (pass.stato === 'rosso') f.rosso++
      else if (pass.stato === 'giallo') f.giallo++
    }
  }

  const passaggi_critici = freq
    .map((f) => {
      const rossoPct = Math.round((f.rosso / n) * 100)
      const gialloPct = Math.round((f.giallo / n) * 100)
      const peso = f.rosso * 2 + f.giallo
      return { ...f, rossoPct, gialloPct, peso }
    })
    .filter((f) => f.rossoPct >= 40 || f.gialloPct >= 50)
    .sort((a, b) => b.peso - a.peso)
    .slice(0, 4)
    .map((f) => {
      if (f.rossoPct >= 40) return `${f.nome} (rosso nel ${f.rossoPct}% degli appuntamenti)`
      return `${f.nome} (giallo nel ${f.gialloPct}%)`
    })

  // Tasso incarico/proposta e rimandi non ancora richiamati.
  const chiusi = suoi.filter((a) => a.esito === 'incarico_preso' || a.esito === 'proposta_accettata').length
  const rimandi = suoi.filter((a) => a.esito === 'rimando').length
  const rimandiRichiamati = suoi.filter((a) => a.esito === 'rimando' && a.rimando_richiamato).length
  const rimandiAperti = rimandi - rimandiRichiamati

  return {
    agente,
    periodo,
    n_appuntamenti: n,
    media_verdi: +(somma.verdi / n).toFixed(1),
    media_gialli: +(somma.gialli / n).toFixed(1),
    media_rossi: +(somma.rossi / n).toFixed(1),
    passaggi_critici,
    tasso_incarico_proposta: `${chiusi} su ${n} chiusi, ${rimandiAperti} rimandi non richiamati`,
  }
}
