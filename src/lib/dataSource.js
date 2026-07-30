// Astrazione della sorgente dati: Supabase quando configurato, altrimenti DEMO.
// Tutta la UI passa da qui, così il passaggio a Supabase è trasparente.

import { supabase, supabaseConfigured } from './supabaseClient.js'
import { demoRecordings } from './demoData.js'
import { elaboraTutte } from '../logic/pipeline.js'

const forced = import.meta.env.VITE_DATA_SOURCE
export const MODE =
  forced === 'demo' ? 'demo' : forced === 'supabase' ? 'supabase' : supabaseConfigured ? 'supabase' : 'demo'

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
