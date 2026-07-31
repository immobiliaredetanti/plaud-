// Analisi "semaforo" dei 12 passaggi (Sistema ForMulas) per gli appuntamenti
// di acquisizione e vendita. Fonte criteri: schema, sezione 3.
//
// Ogni passaggio riceve uno stato verde/giallo/rosso da euristiche testuali.
// Le euristiche sono volutamente conservative: in assenza di segnali chiari il
// passaggio resta "giallo" (esecuzione parziale/incerta) anziché rosso o verde.
// Struttura pensata per essere sostituibile con un giudizio LLM per-passaggio.

import { PASSAGGI, AGENTI, normalize, countHits } from './constants.js'

// Regole per passaggio: segnali che spingono verso verde (positivo) o rosso
// (negativo/mancante). Se non scatta nulla → giallo.
const REGOLE = {
  1: {
    // Lavora su te stesso: sicurezza vs compromessi sul prezzo.
    verde: ['il prezzo e questo', 'vale questa cifra', 'non scendo', 'il valore e', 'sono sicuro', 'ne sono certo', 'la valutazione e corretta'],
    rosso: ['possiamo scendere', 'facciamo come vuole lei', 'ha ragione lei sul prezzo', 'se vuole abbassiamo', 'non saprei', 'mi scuso per il prezzo'],
  },
  2: {
    // Impara a conoscere gli altri: riconoscimenti / "carezze".
    verde: ['complimenti', 'bella casa', 'che bel', 'si vede che', 'ha fatto un ottimo', 'apprezzo', 'bravo', 'brava', 'ha tenuto benissimo'],
    rosso: ['questa casa e messa male', 'ci sono parecchi problemi qui', 'e tutto da rifare'],
  },
  3: {
    // Il fattore amicizia: ascolto e familiarizzazione iniziale.
    verde: ['mi racconti', 'mi dica', 'come mai', 'da quanto tempo', 'come sta', 'piacere di conoscerla', 'parliamo un po', 'mi parli di lei'],
    rosso: ['veniamo subito al punto', 'andiamo al sodo', 'poco tempo', 'facciamo in fretta'],
  },
  4: {
    // Empatia e gestione: empatico + assertivo.
    verde: ['capisco come si sente', 'la capisco', 'immagino', 'pero le dico', 'proprio per questo', 'mi permetta di'],
    rosso: ['non e un mio problema', 'si calmi', 'deve fare cosi e basta'],
  },
  5: {
    // Chi paga e chi decide.
    verde: ['chi decide', 'decidete insieme', 'sua moglie e presente', 'suo marito', 'ci sono entrambi', 'chi si occupa della parte economica', 'firmate entrambi'],
    rosso: [],
    // Rosso "per assenza": gestito sotto (se il tema non emerge affatto).
    assenzaRosso: true,
  },
  6: {
    // Status e ruoli.
    verde: ['lei che e esperto', 'da persona competente', 'lei che se ne intende', 'nel suo ruolo', 'come titolare', 'lei che conosce bene'],
    rosso: ['non credo lei possa', 'lasci fare a me che', 'lei di questo non'],
  },
  7: {
    // Le 8 personalità: calibrazione linguaggio.
    verde: ['fatto su misura per lei', 'so che per lei conta', 'esclusivo', 'prestigio', 'sicuro e solido', 'un affare', 'la scelta razionale', 'un investimento intelligente'],
    rosso: ['parlare di risparmio a un campione', 'argomenti sbagliati'],
  },
  8: {
    // Situazione/problema: far emergere la vera motivazione.
    verde: ['il vero motivo', 'cosa la spinge', 'perche vuole', 'cosa cambierebbe per lei', 'come si sentirebbe', 'cosa la preoccupa', 'qual e la sua esigenza'],
    rosso: [],
    assenzaRosso: true,
  },
  9: {
    // Il Film: caratteristica → vantaggio → conseguenza positiva.
    verde: ['questo significa per lei', 'cosi lei potra', 'si immagini', 'il vantaggio per lei', 'questo le permette di', 'si figuri quando'],
    rosso: ['metri quadri', 'classe energetica', 'anno di costruzione'],
    // I segnali "rosso" qui valgono solo se NON compaiono anche segnali verde.
    rossoSoloSenzaVerde: true,
  },
  10: {
    // Chiudi la vendita.
    verde: ['firmiamo', 'procediamo', 'quando ci vediamo per la firma', 'le va di partire', 'possiamo chiudere', 'facciamo cosi allora', 'preparo i documenti'],
    rosso: [],
    assenzaRosso: true,
  },
  11: {
    // Il questionario: copertura aree chiave.
    verde: ['budget', 'chi decide', 'tempistiche', 'ha gia venduto', 'ha gia comprato', 'come si trova ora', 'cosa cerca', 'ha un mutuo'],
    // Verde se copre molte aree, giallo se poche → soglia gestita sotto.
    soglia: true,
  },
  12: {
    // Superamento obiezioni.
    verde: ['capisco la sua perplessita', 'le porto un esempio', 'ho altri clienti che', 'le do una referenza', 'proprio per questo motivo', 'mi lasci spiegare'],
    rosso: ['non saprei cosa dirle', 'ha ragione lei, forse conviene lasciar perdere', 'su questo non so rispondere'],
  },
}

function statoDaRegola(n, norm) {
  const r = REGOLE[n]
  const verde = countHits(norm, r.verde || [])
  const rosso = countHits(norm, r.rosso || [])

  // Passaggio 11: soglia di copertura aree del questionario.
  if (r.soglia) {
    if (verde.hits >= 4) return { stato: 'verde', nota: `Copre ${verde.hits} aree chiave del questionario` }
    if (verde.hits >= 1) return { stato: 'giallo', nota: `Copre solo ${verde.hits} area/e del questionario` }
    return { stato: 'rosso', nota: 'Nessuna domanda strutturata, improvvisa' }
  }

  // Passaggio 9: i segnali "tecnici" contano come rosso solo se manca il "film".
  if (r.rossoSoloSenzaVerde) {
    if (verde.hits >= 1) return { stato: 'verde', nota: 'Costruisce vantaggio → beneficio per il cliente' }
    if (rosso.hits >= 1) return { stato: 'rosso', nota: 'Resta sui soli dati tecnici, nessuna trasformazione' }
    return { stato: 'giallo', nota: 'Elenca vantaggi senza costruire il "film"' }
  }

  if (verde.hits >= 1 && rosso.hits === 0) {
    return { stato: 'verde', nota: descriviVerde(n, verde.matched) }
  }
  if (rosso.hits >= 1 && verde.hits === 0) {
    return { stato: 'rosso', nota: descriviRosso(n, rosso.matched) }
  }
  if (verde.hits >= 1 && rosso.hits >= 1) {
    return { stato: 'giallo', nota: 'Segnali contrastanti: comportamento incostante' }
  }
  // Nessun segnale.
  if (r.assenzaRosso) {
    return { stato: 'rosso', nota: descriviAssente(n) }
  }
  return { stato: 'giallo', nota: 'Eseguito in modo parziale o non chiaramente rilevabile' }
}

function descriviVerde(n, matched) {
  const testi = {
    1: 'Mostra sicurezza sul valore, non scende a compromessi',
    2: 'Fa riconoscimenti positivi genuini verso il cliente',
    3: 'Lascia spazio all\'ascolto e alla familiarizzazione',
    4: 'Empatico e allo stesso tempo assertivo',
    5: 'Verifica chi decide / chi paga',
    6: 'Riconosce e conferma il ruolo/status del cliente',
    7: 'Calibra gli argomenti sul tipo di personalità',
    8: 'Fa emergere la vera motivazione emotiva',
    9: 'Costruisce vantaggio → beneficio per il cliente',
    10: 'Tenta la chiusura in modo deciso',
    11: 'Copre le aree chiave del questionario',
    12: 'Gestisce le obiezioni con le tecniche del manuale',
  }
  return testi[n]
}

function descriviRosso(n, matched) {
  const testi = {
    1: 'Si sminuisce / scende a compromessi eccessivi sul prezzo',
    2: 'Solo osservazioni negative, nessun riconoscimento',
    3: 'Nessuna familiarizzazione, dritto al punto',
    4: 'Ignora il tono emotivo del cliente',
    6: 'Ignora o sminuisce lo status del cliente',
    7: 'Argomenti sbagliati per quella personalità',
    9: 'Resta sui soli dati tecnici',
    12: 'Si blocca sull\'obiezione, resta irrisolta',
  }
  return testi[n] || 'Segnale negativo rilevato'
}

function descriviAssente(n) {
  const testi = {
    5: 'Non chiede chi decide/paga: rischio di trattare con la persona sbagliata',
    8: 'Non indaga il motivo emotivo dietro la richiesta',
    10: 'Non tenta la chiusura, lascia la trattativa aperta',
  }
  return testi[n] || 'Passaggio assente'
}

// --- Riconoscimento agente ---
export function riconosciAgente(rec = {}) {
  // 1) Speaker ID di Plaud, se etichettato con un nome noto.
  if (Array.isArray(rec.speakers)) {
    const match = rec.speakers.find((s) => AGENTI.some((a) => normalize(String(s)).includes(normalize(a))))
    if (match) {
      const agente = AGENTI.find((a) => normalize(String(match)).includes(normalize(a)))
      return { agente, agente_confidenza: 'alta' }
    }
  }
  // 2) Agente indicato esplicitamente sull'appuntamento (es. da calendario).
  if (rec.agente && AGENTI.includes(rec.agente)) {
    return { agente: rec.agente, agente_confidenza: 'alta' }
  }
  // 3) Nome nel titolo: spesso l'agente si scrive nel nome della registrazione
  //    ("Acquisizione MARIA ED EDOARDO A NUOVA OLONIO"). Vale più del testo,
  //    dove i nomi compaiono anche solo perché citati di sfuggita.
  const normTitolo = normalize(rec.titolo || '')
  const nelTitolo = AGENTI.filter((a) => normTitolo.includes(normalize(a)))
  if (nelTitolo.length === 1) return { agente: nelTitolo[0], agente_confidenza: 'alta' }

  // 4) Nome pronunciato nel testo: conta le occorrenze invece della semplice
  //    presenza. In un appuntamento l'agente che lo conduce viene nominato
  //    molte più volte dei colleghi citati di passaggio, quindi il più
  //    frequente è quasi sempre quello giusto.
  const norm = normalize([rec.titolo, rec.summary, rec.transcript].filter(Boolean).join(' '))
  const conteggi = AGENTI
    .map((a) => ({ agente: a, n: contaOccorrenze(norm, normalize(a)) }))
    .filter((c) => c.n > 0)
    .sort((a, b) => b.n - a.n)

  if (conteggi.length === 0) return { agente: null, agente_confidenza: 'bassa' }
  if (conteggi.length === 1) return { agente: conteggi[0].agente, agente_confidenza: 'media' }

  // Se più agenti compaiono, serve un vincitore netto (almeno il doppio del
  // secondo) per potersi fidare: altrimenti erano davvero in due.
  const [primo, secondo] = conteggi
  if (nelTitolo.length > 1) return { agente: primo.agente, agente_confidenza: 'bassa' }
  if (primo.n >= secondo.n * 2) return { agente: primo.agente, agente_confidenza: 'media' }
  return { agente: primo.agente, agente_confidenza: 'bassa' }
}

// Quante volte una parola compare nel testo normalizzato (confine di parola).
function contaOccorrenze(norm, parola) {
  if (!parola) return 0
  const re = new RegExp(`\\b${parola.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g')
  return (norm.match(re) || []).length
}

// --- Riconoscimento esito ---
const SEGNALI_ESITO = {
  incarico_preso: ['firmiamo l\'incarico', 'firmato il mandato', 'firmiamo il mandato', 'ci ha dato l\'incarico', 'procediamo con l\'incarico', 'affidiamo a voi', 'mi affido a voi'],
  proposta_accettata: ['accetto la proposta', 'accettiamo l\'offerta', 'ci sto', 'affare fatto', 'accetto l\'offerta', 'va bene facciamo cosi al prezzo'],
  rimando: ['ci pensiamo', 'ci pensa su', 'ci risentiamo', 'devo parlarne con', 'ne parlo con', 'le faccio sapere', 'ci sentiamo la prossima', 'fammi pensare', 'ci aggiorniamo'],
}

export function riconosciEsito(rec = {}) {
  const testo = [rec.summary, rec.transcript].filter(Boolean).join('\n')
  const norm = normalize(testo)
  for (const esito of ['incarico_preso', 'proposta_accettata', 'rimando']) {
    const { hits, matched } = countHits(norm, SEGNALI_ESITO[esito])
    if (hits >= 1) {
      return { esito, esito_dettaglio: dettaglioEsito(esito, matched) }
    }
  }
  return { esito: 'nessun_esito', esito_dettaglio: 'Nessun segnale chiaro di chiusura o rimando nel testo.' }
}

function dettaglioEsito(esito, matched) {
  if (esito === 'incarico_preso') return 'Accordo verbale/firma sul mandato rilevato nel testo.'
  if (esito === 'proposta_accettata') return 'Accettazione della proposta economica rilevata nel testo.'
  if (esito === 'rimando') return `Il cliente rimanda la decisione ("${matched[0]}").`
  return ''
}

// --- Follow-up consigliato (per rimandi o nessun esito) ---
export function generaFollowUp(rec, analisi) {
  if (analisi.esito === 'incarico_preso' || analisi.esito === 'proposta_accettata') return null
  const nome = (analisi.partecipanti && analisi.partecipanti.find((p) => /sig/i.test(p))) || 'Buongiorno'
  const motivo = analisi.esito === 'rimando'
    ? 'so che voleva pensarci con calma'
    : 'volevo ringraziarla per il tempo dedicato all\'incontro'
  return `${nome}, ${motivo}. Resto a disposizione per qualsiasi dubbio: se le fa piacere ci risentiamo nei prossimi giorni per fare il punto. A presto, ${rec.agente || analisi.agente || 'il suo agente'}.`
}

/**
 * Analizza un appuntamento di acquisizione/vendita.
 * @returns oggetto conforme allo schema sezione 3.
 */
export function analizzaAppuntamento(rec = {}, partecipanti = []) {
  const testo = [rec.summary, rec.transcript].filter(Boolean).join('\n')
  const norm = normalize(testo)

  const passaggi = PASSAGGI.map((p) => {
    const { stato, nota } = statoDaRegola(p.n, norm)
    return { n: p.n, nome: p.nome, stato, nota }
  })

  const verdi = passaggi.filter((p) => p.stato === 'verde').length
  const gialli = passaggi.filter((p) => p.stato === 'giallo').length
  const rossi = passaggi.filter((p) => p.stato === 'rosso').length

  const { agente, agente_confidenza } = riconosciAgente(rec)
  const { esito, esito_dettaglio } = riconosciEsito(rec)

  const analisi = {
    recording_id: rec.recording_id || rec.id,
    categoria: rec.categoria,
    agente,
    agente_confidenza,
    partecipanti,
    passaggi,
    punteggio_complessivo: `${verdi} verdi, ${gialli} gialli, ${rossi} rossi`,
    conteggio: { verdi, gialli, rossi },
    sintesi: sintetizza(verdi, gialli, rossi, esito),
    esito,
    esito_dettaglio,
    follow_up_consigliato: null,
  }
  analisi.follow_up_consigliato = generaFollowUp(rec, analisi)
  return analisi
}

function sintetizza(verdi, gialli, rossi, esito) {
  const livello = verdi >= 8 ? 'appuntamento molto solido' : verdi >= 5 ? 'appuntamento discreto' : 'appuntamento con margini di miglioramento'
  const chiusura = {
    incarico_preso: ' Incarico acquisito.',
    proposta_accettata: ' Proposta accettata.',
    rimando: ' Il cliente ha rimandato la decisione.',
    nessun_esito: ' Esito ancora aperto.',
  }[esito] || ''
  return `${livello.charAt(0).toUpperCase() + livello.slice(1)}: ${verdi} verdi, ${gialli} gialli, ${rossi} rossi.${chiusura}`
}
