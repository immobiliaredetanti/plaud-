// Mapper Plaud → schema `recordings`.
//
// Converte le risposte del connettore MCP Plaud nel formato riga della tabella
// `recordings` (vedi supabase/schema.sql), lo stesso atteso da logic/pipeline.js.
//
// Due sorgenti supportate (l'estrazione avviene via MCP lato Claude/sessione):
//   • get_file  → risposta unica con `source_list` (trascrizione) e `note_list`
//                 (summary). Comodo: una sola chiamata per registrazione.
//   • get_transcript / get_note → utili per le registrazioni lunghe, paginate.
//
// Funzioni pure, nessuna chiamata di rete. Tolleranti ai nomi dei campi perché
// il formato Plaud può variare tra blocchi/versioni.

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
  if (typeof value === 'number') {
    const ms = value < 1e12 ? value * 1000 : value
    return new Date(ms).toISOString().slice(0, 10)
  }
  const d = new Date(value)
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10)
  const m = String(value).match(/\d{4}-\d{2}-\d{2}/)
  return m ? m[0] : null
}

// Gli speaker Plaud sono spesso etichette generiche ("Speaker 1"): non sono nomi
// reali, quindi non vanno salvati come partecipanti (li deduce la pipeline dal testo).
function speakerReale(s) {
  return s && !/^speaker\s*\d+$/i.test(String(s).trim())
}

// Costruisce testo + speaker da una lista di utterance ({content|text, speaker}).
function daUtterances(utterances) {
  const speakers = new Set()
  const righe = []
  for (const u of utterances) {
    const sp = pick(u, ['speaker', 'speaker_name', 'speaker_label', 'name'])
    const t = pick(u, ['content', 'text', 'sentence', 'value'], '')
    if (speakerReale(sp)) speakers.add(String(sp).trim())
    righe.push(sp ? `${sp}: ${t}` : String(t))
  }
  return { text: righe.join('\n').trim(), speakers: [...speakers] }
}

// Estrae il testo della trascrizione da forme diverse:
//  - stringa
//  - array di utterance
//  - { segments|utterances: [...] }  (output di get_transcript)
export function estraiTranscript(transcript) {
  if (!transcript) return { text: '', speakers: [] }
  if (typeof transcript === 'string') return { text: transcript, speakers: [] }
  if (Array.isArray(transcript)) return daUtterances(transcript)

  const diretto = pick(transcript, ['text', 'transcript', 'content', 'full_text'])
  const segments = pick(transcript, ['segments', 'utterances', 'sentences', 'paragraphs'])
  if (Array.isArray(segments) && segments.length) return daUtterances(segments)
  return { text: typeof diretto === 'string' ? diretto.trim() : '', speakers: [] }
}

// Estrae il summary da una "note" Plaud (get_note) in forme diverse.
export function estraiSummary(note) {
  if (!note) return ''
  if (typeof note === 'string') return note
  if (Array.isArray(note)) return note.map(estraiSummary).filter(Boolean).join('\n\n')
  return String(
    pick(note, ['summary', 'text', 'content', 'data_content', 'body', 'ai_summary', 'overview'], '')
  )
}

// --- Sorgente get_file: source_list (trascrizione) + note_list (summary) ---

// Dal `source_list` di get_file estrae la trascrizione. Preferisce il blocco
// `transaction` (grezzo con speaker+timestamp); il data_content è una stringa JSON.
export function estraiTranscriptDaSource(sourceList = [], preferito = 'transaction') {
  if (!Array.isArray(sourceList)) return { text: '', speakers: [] }
  const byType = (t) => sourceList.find((s) => (s.data_type || '').includes(t))
  const blocco = byType(preferito) || byType('transaction') || sourceList[0]
  if (!blocco) return { text: '', speakers: [] }

  let content = blocco.data_content
  if (typeof content === 'string' && content.trim().startsWith('[')) {
    try { content = JSON.parse(content) } catch { /* lascia stringa */ }
  }
  return estraiTranscript(content)
}

// Dal `note_list` di get_file estrae il summary (blocco auto_sum_note).
export function estraiSummaryDaNote(noteList = []) {
  if (!Array.isArray(noteList)) return ''
  const nota = noteList.find((n) => (n.data_type || '').includes('sum')) || noteList[0]
  return nota ? String(nota.data_content || '') : ''
}

/**
 * Mappa una risposta get_file (metadati + source_list + note_list) su una riga.
 * @param {object} file risposta di get_file
 */
export function mapFromGetFile(file = {}) {
  const { text, speakers } = estraiTranscriptDaSource(file.source_list)
  const summary = estraiSummaryDaNote(file.note_list)
  return buildRow(file, { text, speakers, summary })
}

/**
 * Mappa da chiamate separate get_file (solo metadati) + get_transcript + get_note.
 * @param {object} file       metadati (get_file o elemento di list_files)
 * @param {object} [opts]     { transcript, note } output dei rispettivi tool
 */
export function mapPlaudToRecording(file, opts = {}) {
  // Se il file porta già source_list/note_list, usali.
  if (file && (file.source_list || file.note_list) && !opts.transcript && !opts.note) {
    return mapFromGetFile(file)
  }
  const { text, speakers } = estraiTranscript(opts.transcript)
  const summary = estraiSummary(opts.note)
  return buildRow(file, { text, speakers, summary })
}

// Costruisce la riga `recordings` dai pezzi già estratti.
function buildRow(file = {}, { text = '', speakers = [], summary = '' } = {}) {
  const id = pick(file, ['id', 'file_id', 'uuid', 'recording_id'])
  return {
    id: id ? `plaud_${id}` : `plaud_${Date.now()}`,
    data: toDateOnly(pick(file, ['start_at', 'created_at', 'start_time', 'date', 'recorded_at', 'timestamp'])),
    titolo: pick(file, ['name', 'title', 'filename', 'display_name'], null),
    // agente/cliente non noti a Plaud: dedotti dalla pipeline o compilati a mano.
    agente: null,
    cliente: null,
    speakers,
    summary,
    transcript: text,
    audio_url: pick(file, ['presigned_url', 'audio_url', 'url', 'download_url', 'file_url'], null),
  }
}

/** Mappa un batch. `items` = [ getFileResponse | { file, transcript?, note? } ]. */
export function mapPlaudBatch(items = []) {
  return items.map((it) =>
    it && it.file ? mapPlaudToRecording(it.file, { transcript: it.transcript, note: it.note }) : mapFromGetFile(it)
  )
}
