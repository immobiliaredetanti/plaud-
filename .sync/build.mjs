// Costruisce src/data/plaudReal.json dai file grezzi in .sync/raw/ usando il
// mapper reale del progetto (src/lib/plaudMapper.js), così il formato è
// esattamente quello atteso da logic/pipeline.js.
//
// Uso: node .sync/build.mjs

import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mapFromGetFile } from '../src/lib/plaudMapper.js'
import { elabora } from '../src/logic/pipeline.js'

const qui = dirname(fileURLToPath(import.meta.url))
const rawDir = join(qui, 'raw')
const out = join(qui, '..', 'src', 'data', 'plaudReal.json')

const files = readdirSync(rawDir).filter((f) => f.endsWith('.json'))

const righe = files.map((f) => {
  const grezzo = JSON.parse(readFileSync(join(rawDir, f), 'utf8'))
  return mapFromGetFile(grezzo)
})

// Ordina dalla più recente.
righe.sort((a, b) => String(b.data).localeCompare(String(a.data)))

writeFileSync(out, JSON.stringify(righe, null, 2) + '\n')

// Report di controllo: come la pipeline classifica ogni registrazione.
console.log(`Scritte ${righe.length} registrazioni in src/data/plaudReal.json\n`)
for (const r of righe) {
  const e = elabora(r)
  const parole = (r.transcript || '').split(/\s+/).filter(Boolean).length
  console.log(
    `${r.data}  ${String(e.categoria).padEnd(14)} ${String(e.confidenza).padEnd(6)}` +
      ` ${String(parole).padStart(5)} parole  ${(r.titolo || '').slice(0, 52)}`
  )
}
