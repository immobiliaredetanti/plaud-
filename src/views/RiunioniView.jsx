import React, { useMemo, useState } from 'react'
import { Chips, CopyBox } from '../components/ui.jsx'
import { TEAM } from '../logic/constants.js'

export default function RiunioniView({ records }) {
  const riunioni = records.filter((r) => r.categoria === 'riunione_team' && r.analisi)
  const [resp, setResp] = useState('tutti')

  // Vista to-do aperti per responsabile.
  const todos = useMemo(() => {
    const out = []
    for (const r of riunioni) {
      for (const t of r.analisi.to_do) {
        out.push({ ...t, data: r.data, recording_id: r.recording_id })
      }
    }
    return out
  }, [riunioni])

  const todosFiltrati = resp === 'tutti' ? todos : todos.filter((t) => t.responsabile === resp)

  return (
    <>
      <div className="page-head">
        <h1>Riunioni team</h1>
        <p>To-do aperti per responsabile, con scadenze, e mail di riepilogo pronta.</p>
      </div>

      <div className="card">
        <div className="card-row">
          <h3>To-do aperti</h3>
          <label className="field">
            Responsabile
            <select value={resp} onChange={(e) => setResp(e.target.value)}>
              <option value="tutti">Tutti</option>
              {TEAM.map((n) => <option key={n} value={n}>{n}</option>)}
              <option value="da assegnare">Da assegnare</option>
            </select>
          </label>
        </div>
        {todosFiltrati.length === 0 ? (
          <div className="empty">Nessun to-do.</div>
        ) : (
          <table className="data">
            <thead><tr><th>Cosa</th><th>Responsabile</th><th>Scadenza</th><th>Riunione</th></tr></thead>
            <tbody>
              {todosFiltrati.map((t, i) => (
                <tr key={i}>
                  <td>{t.cosa}</td>
                  <td>{t.responsabile}</td>
                  <td>{t.scadenza}</td>
                  <td className="muted small">{t.data}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {riunioni.map((r) => (
        <div className="card" key={r.recording_id}>
          <div className="card-row">
            <div>
              <h3>{r.titolo || 'Riunione'}</h3>
              <div className="muted small">{r.data} · {r.recording_id}</div>
            </div>
          </div>
          <div className="small" style={{ margin: '6px 0' }}>
            <span className="muted">Partecipanti:</span> <Chips items={r.analisi.partecipanti} />
          </div>

          {r.analisi.decisioni.length > 0 && (
            <>
              <div className="muted small" style={{ marginTop: 8 }}>Decisioni</div>
              <ul style={{ margin: '4px 0' }}>{r.analisi.decisioni.map((d, i) => <li key={i} className="small">{d}</li>)}</ul>
            </>
          )}

          {r.mail && (
            <div style={{ marginTop: 10 }}>
              <div className="muted small">✉️ Mail di riepilogo (trigger automatico) → {r.mail.destinatari.length ? r.mail.destinatari.join(', ') : 'tutto il team'}</div>
              <CopyBox testo={`Oggetto: ${r.mail.oggetto}\n\n${r.mail.corpo}`}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>Oggetto: {r.mail.oggetto}</div>
                <pre style={{ whiteSpace: 'pre-wrap', margin: 0, font: 'inherit' }}>{r.mail.corpo}</pre>
              </CopyBox>
            </div>
          )}
        </div>
      ))}
    </>
  )
}
