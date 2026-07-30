import React from 'react'
import { CopyBox } from '../components/ui.jsx'
import { scalettaLead } from '../logic/profilazione.js'

function scoreColor(s) {
  if (s >= 8) return 'var(--verde)'
  if (s >= 5) return 'var(--giallo)'
  return 'var(--rosso)'
}

export default function LeadView({ records }) {
  const schede = records.filter((r) => r.categoria === 'profilazione' && r.analisi).map((r) => r.analisi)
  const ordinati = scalettaLead(schede)

  return (
    <>
      <div className="page-head">
        <h1>Lead</h1>
        <p>Scaletta acquirenti ordinata per punteggio, con scheda e messaggio pronto da inviare.</p>
      </div>

      {ordinati.length === 0 && <div className="empty">Nessuna profilazione.</div>}

      {ordinati.map((s, i) => (
        <div className="card" key={s.recording_id}>
          <div className="card-row">
            <div style={{ display: 'flex', gap: 12, alignItems: 'baseline' }}>
              <div className="rank">#{i + 1}</div>
              <div>
                <h3>{s.cliente}</h3>
                <div className="muted small">{s.data} · {s.recording_id}</div>
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div className="lead-score" style={{ color: scoreColor(s.punteggio_lead) }}>{s.punteggio_lead}/10</div>
              <div className="muted small">punteggio lead</div>
            </div>
          </div>

          <table className="data" style={{ marginTop: 8 }}>
            <tbody>
              <tr><th>Potere economico</th><td>{s.potere_economico}</td></tr>
              <tr><th>Potere decisionale</th><td>{s.potere_decisionale}</td></tr>
              <tr><th>Situazione/problema</th><td>{s.situazione_problema}</td></tr>
              <tr><th>Finanziabilità</th><td>{s.finanziabilita}</td></tr>
              <tr><th>Altri segnali</th><td>{s.altri_segnali_utili}</td></tr>
            </tbody>
          </table>

          <div style={{ marginTop: 8 }}>
            <div className="muted small">Messaggio post-call</div>
            <CopyBox testo={s.messaggio_post_call}>{s.messaggio_post_call}</CopyBox>
          </div>
        </div>
      ))}
    </>
  )
}
