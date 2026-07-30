import React, { useState } from 'react'
import { CategoriaBadge, ConfidenzaBadge, StatoBadge, Chips } from '../components/ui.jsx'
import { CATEGORIE, CATEGORIA_LABEL } from '../logic/constants.js'

export default function FeedView({ records }) {
  const [cat, setCat] = useState('tutte')
  const [soloRivedere, setSoloRivedere] = useState(false)

  const filtrate = records.filter((r) => {
    if (cat !== 'tutte' && r.categoria !== cat) return false
    if (soloRivedere && r.stato_elaborazione !== 'da_rivedere') return false
    return true
  })

  return (
    <>
      <div className="page-head">
        <h1>Feed cronologico</h1>
        <p>Tutte le registrazioni Plaud con categoria e stato di elaborazione.</p>
      </div>

      <div className="toolbar">
        <label className="field">
          Categoria
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="tutte">Tutte</option>
            {CATEGORIE.map((c) => <option key={c} value={c}>{CATEGORIA_LABEL[c]}</option>)}
          </select>
        </label>
        <label className="field">
          <input type="checkbox" checked={soloRivedere} onChange={(e) => setSoloRivedere(e.target.checked)} />
          Solo da rivedere
        </label>
        <span className="muted small" style={{ marginLeft: 'auto' }}>{filtrate.length} registrazioni</span>
      </div>

      {filtrate.length === 0 && <div className="empty">Nessuna registrazione con questi filtri.</div>}

      {filtrate.map((r) => (
        <div className="card" key={r.recording_id}>
          <div className="card-row">
            <div>
              <h3>{r.titolo || r.recording_id}</h3>
              <div className="muted small">{r.data} · {r.recording_id}</div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <CategoriaBadge categoria={r.categoria} />
              <ConfidenzaBadge confidenza={r.confidenza} />
              <StatoBadge stato={r.stato_elaborazione} />
            </div>
          </div>
          {r.summary && <p className="muted small" style={{ margin: '8px 0 6px' }}>{r.summary}</p>}
          <div className="small"><span className="muted">Partecipanti:</span> <Chips items={r.partecipanti} /></div>
          {r.stato_elaborazione === 'da_rivedere' && (
            <div className="callout warn" style={{ marginTop: 8 }}>
              Confidenza bassa: segnalata per revisione manuale, non elaborata in automatico oltre.
            </div>
          )}
        </div>
      ))}
    </>
  )
}
