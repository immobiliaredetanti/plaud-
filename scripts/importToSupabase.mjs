#!/usr/bin/env node
// Importa registrazioni Plaud (già estratte via MCP) dentro Supabase.
//
// Flusso previsto:
//   1) Claude, con il connettore Plaud attivo, chiama list_files/get_transcript/
//      get_note e salva un JSON con gli oggetti grezzi (batch) o già mappati.
//   2) Questo script mappa (se serve) e fa upsert nella tabella `recordings`.
//
// Uso:
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
//     node scripts/importToSupabase.mjs plaud-dump.json
//
// Formato del JSON accettato:
//   - batch grezzo:  [{ "file": {...}, "transcript": {...}, "note": {...} }, ...]
//   - righe mappate: [{ "id": "plaud_...", "data": "...", "transcript": "..." }, ...]
//
// NB: usa la SERVICE ROLE KEY (solo lato server / CLI): non va mai nel frontend.

import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { mapPlaudBatch } from '../src/lib/plaudMapper.js'

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  console.error('Errore: imposta SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (o le VITE_*).')
  process.exit(1)
}

const fileArg = process.argv[2]
if (!fileArg) {
  console.error('Uso: node scripts/importToSupabase.mjs <plaud-dump.json>')
  process.exit(1)
}

const raw = JSON.parse(readFileSync(fileArg, 'utf8'))
const items = Array.isArray(raw) ? raw : raw.items || []

// Se gli elementi sono batch grezzi Plaud ({file,...}) li mappiamo; se sono già
// righe (hanno "id" e "transcript") li usiamo così come sono.
const rows =
  items.length && items[0] && items[0].file
    ? mapPlaudBatch(items)
    : items

// Scarta righe senza id o senza contenuto utile.
const validi = rows.filter((r) => r.id && (r.transcript || r.summary))
if (!validi.length) {
  console.error('Nessuna registrazione valida da importare.')
  process.exit(1)
}

const supabase = createClient(url, key, { auth: { persistSession: false } })

const { data, error } = await supabase
  .from('recordings')
  .upsert(validi, { onConflict: 'id' })
  .select('id')

if (error) {
  console.error('Upsert fallito:', error.message)
  process.exit(1)
}

console.log(`Importate/aggiornate ${data.length} registrazioni su Supabase:`)
for (const r of data) console.log('  -', r.id)
