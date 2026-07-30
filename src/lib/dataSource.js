// Astrazione della sorgente dati: Supabase quando configurato, altrimenti DEMO.
// Tutta la UI passa da qui, così il passaggio a Supabase è trasparente.

import { supabase, supabaseConfigured } from './supabaseClient.js'
import { demoRecordings } from './demoData.js'
import realeRecordings from '../data/plaudReal.json'
import { elaboraTutte } from '../logic/pipeline.js'

// Registrazioni reali importate da Plaud (via MCP) e incluse nel bundle: nessun
// backend richiesto. Il file src/data/plaudReal.json viene popolato dal sync.
const hasReale = Array.isArray(realeRecordings) && realeRecordings.length > 0

const forced = import.meta.env.VITE_DATA_SOURCE
export const MODE =
  forced === 'demo' ? 'demo'
    : forced === 'supabase' ? 'supabase'
    : forced === 'reale' ? 'reale'
    : supabaseConfigured ? 'supabase'
    : hasReale ? 'reale'
    : 'demo'

/**
 * Carica tutte le registrazioni grezze.
 * In DEMO ritorna i dati di esempio; con Supabase legge la tabella `recordings`.
 */
export async function caricaRegistrazioni() {
  if (MODE === 'supabase') {
    const { data, error } = await supabase
      .from('recordings')
      .select('*')
      .order('data', { ascending: false })
    if (error) throw error
    // Mappa i campi del DB sul formato atteso dalla pipeline.
    return (data || []).map((r) => ({
      id: r.id,
      data: r.data,
      titolo: r.titolo,
      agente: r.agente,
      cliente: r.cliente,
      speakers: r.speakers || [],
      summary: r.summary || '',
      transcript: r.transcript || '',
    }))
  }
  if (MODE === 'reale') return realeRecordings
  return demoRecordings
}

/**
 * Carica ed elabora le registrazioni (classificazione + analisi di categoria).
 * @returns array di record arricchiti (vedi logic/pipeline.js).
 */
export async function caricaEElabora() {
  const raw = await caricaRegistrazioni()
  const elaborate = elaboraTutte(raw)
  // Ordina dal più recente.
  return elaborate.sort((a, b) => String(b.data).localeCompare(String(a.data)))
}
