import React from 'react'
import { AGENTI } from '../logic/constants.js'
import { statsAgente } from '../logic/aggregazione.js'

export default function AgentiView({ records }) {
  const analisi = records
    .filter((r) => (r.categoria === 'acquisizione' || r.categoria === 'vendita') && r.analisi)
    .map((r) => r.analisi)

  const stats = AGENTI.map((a) => statsAgente(a, analisi, 'periodo corrente'))

  return (
    <>
      <div className="page-head">
        <h1>Vista per agente</h1>
        <p>Media verdi/gialli/rossi, passaggi critici ricorrenti e tasso incarico/proposta.</p>
      </div>

      <div className="agent-grid">
        {stats.map((s) => (
          <div className="card" key={s.agente}>
            <div className="card-row">
              <h3>{s.agente}</h3>
              <span className="muted small">{s.n_appuntamenti} appuntamenti</span>
            </div>

            {s.n_appuntamenti === 0 ? (
              <div className="muted small" style={{ marginTop: 6 }}>Nessun appuntamento attribuito con confidenza sufficiente.</div>
            ) : (
              <>
                <div className="stat-row">
                  <div className="stat"><div className="v verde">{s.media_verdi}</div><div className="l">media verdi</div></div>
                  <div className="stat"><div className="v giallo">{s.media_gialli}</div><div className="l">media gialli</div></div>
                  <div className="stat"><div className="v rosso">{s.media_rossi}</div><div className="l">media rossi</div></div>
                </div>

                <div className="muted small" style={{ marginTop: 6 }}>Passaggi critici</div>
                {s.passaggi_critici.length ? (
                  <ul style={{ margin: '4px 0' }}>
                    {s.passaggi_critici.map((p, i) => <li key={i} className="small">{p}</li>)}
                  </ul>
                ) : <div className="small">Nessun passaggio critico ricorrente 👍</div>}

                <div className="callout" style={{ marginTop: 8 }}>
                  <strong>Tasso incarico/proposta</strong>
                  <span className="small">{s.tasso_incarico_proposta}</span>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
