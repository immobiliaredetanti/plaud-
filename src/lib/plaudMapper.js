// Mapper Plaud → schema `recordings`.
//
// Converte gli oggetti restituiti dal connettore MCP Plaud (list_files / get_file
// / get_note / get_transcript) nel formato riga della tabella `recordings`
// (vedi supabase/schema.sql) — lo stesso formato atteso da src/logic/pipeline.js.
//
// È una funzione PURA e tollerante ai nomi dei campi: il formato esatto del
// connettore Plaud può variare, quindi accettiamo più alias per ciascun campo.
// Nessuna chiamata di rete qui: l'estrazione dati Plaud avviene via MCP (lato
// Claude/sessione) e i risultati grezzi vengono passati a questo mapper.

// Ritorna il primo valore definito tra una lista di possibili chiavi.
function pick(obj, keys, fallback = undefined) {
  if (!obj) return fallback
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k]
  }
  return fallback
}

// Normalizza una data/orario ISO in "YYYY-MM-DD".
export function toDateOnly(value) {
  if (!value) return null
  // Epoch (secondi o millisecondi).
  if (typeof value === 'number') {
    const ms = value < 1e12 ? value * 1000 : value
    return new Date(ms).toISOString().slice(0, 10)
  }
  const d = new Date(value)
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10)
  // Già in forma YYYY-MM-DD... .
  const m = String(value).match(/\d{4}-\d{2}-\d{2}/)
  return m ? m[0] : null
}

// Estrae il testo della trascrizione da forme diverse:
// - stringa diretta
// - { text: "..." }
// - { segments: [{ speaker, text }] } / { utterances: [...] }
export function estraiTranscript(transcript) {
  if (!transcript) return { text: '', speakers: [] }
  if (typeof transcript === 'string') return { text: transcript, speakers: [] }

  const diretto = pick(transcript, ['text', 'transcript', 'content', 'full_text'])
  const segments =
    pick(transcript, ['segments', 'utterances', 'sentences', 'paragraphs']) || []

  const speakers = new Set()
  let text = typeof diretto === 'string' ? diretto : ''

  if (Array.isArray(segments) && segments.length) {
    const righe = []
    for (const s of segments) {
      const sp = pick(s, ['speaker', 'speaker_name', 'speaker_label', 'name'])
      const t = pick(s, ['text', 'content', 'sentence', 'value'], '')
      if (sp) speakers.add(String(sp))
      righe.push(sp ? `${sp}: ${t}` : String(t))
    }
    if (!text) text = righe.join('\n')
  }

  return { text: (text || '').trim(), speakers: [...speakers] }
}

// Estrae il summary da una "note" Plaud (get_note) in forme diverse.
export function estraiSummary(note) {
  if (!note) return ''
  if (typeof note === 'string') return note
  return String(
    pick(note, ['summary', 'text', 'content', 'body', 'ai_summary', 'overview'], '')
  )
}

/**
 * Mappa una registrazione Plaud su una riga `recordings`.
 * @param {object} file        oggetto da list_files / get_file
 * @param {object} [opts]
 * @param {object|string} [opts.transcript]  risultato di get_transcript
 * @param {object|string} [opts.note]        risultato di get_note
 * @returns {object} riga pronta per l'upsert su Supabase
 */
export function mapPlaudToRecording(file, opts = {}) {
  const { text, speakers } = estraiTranscript(opts.transcript)
  const summary = estraiSummary(opts.note)

  const id = pick(file, ['id', 'file_id', 'uuid', 'recording_id'])
  return {
    // Prefisso per coerenza con gli id demo e per riconoscere l'origine.
    id: id ? `plaud_${id}` : `plaud_${Date.now()}`,
    data: toDateOnly(pick(file, ['created_at', 'start_time', 'date', 'recorded_at', 'createTime', 'timestamp'])),
    titolo: pick(file, ['name', 'title', 'filename', 'display_name'], null),
    // agente/cliente non sono noti a Plaud: restano null e verranno dedotti
    // dalla pipeline (speaker ID / testo) o compilati a mano.
    agente: null,
    cliente: null,
    speakers,
    summary,
    transcript: text,
    audio_url: pick(file, ['audio_url', 'url', 'download_url', 'file_url'], null),
  }
}

/** Mappa un batch. `items` = [{ file, transcript?, note? }, ...]. */
export function mapPlaudBatch(items = []) {
  return items.map((it) => mapPlaudToRecording(it.file, { transcript: it.transcript, note: it.note }))
}
