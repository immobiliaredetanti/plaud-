import React, { useState } from 'react'
import { CategoriaBadge, ScoreStrip, CountPills, CopyBox, Chips } from '../components/ui.jsx'
import { AGENTI } from '../logic/constants.js'

const ESITO_LABEL = {
  incarico_preso: '✅ Incarico preso',
  proposta_accettata: '✅ Proposta accettata',
  rimando: '⏳ Rimando',
  nessun_esito: '◻️ Nessun esito',
}

export default function AcquisizioniView({ records }) {
  const appuntamenti = records.filter((r) => (r.categoria === 'acquisizione' || r.categoria === 'vendita') && r.analisi)
  const [agente, setAgente] = useState('tutti')

  const filtrati = agente === 'tutti' ? appuntamenti : appuntamenti.filter((r) => r.analisi.agente === agente)

  return (
    <>
      <div className="page-head">
        <h1>Acquisizioni / Vendite</h1>
        <p>Semaforo dei 12 passaggi (Sistema ForMulas) per appuntamento, con esito e follow-up.</p>
      </div>

      <div className="toolbar">
        <label className="field">
          Agente
          <select value={agente} onChange={(e) => setAgente(e.target.value)}>
            <option value="tutti">Tutti</option>
            {AGENTI.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <span className="muted small" style={{ marginLeft: 'auto' }}>{filtrati.length} appuntamenti</span>
      </div>

      {filtrati.length === 0 && <div className="empty">Nessun appuntamento.</div>}

      {filtrati.map((r) => {
        const a = r.analisi
        const c = a.conteggio
        return (
          <div className="card" key={r.recording_id}>
            <div className="card-row">
              <div>
                <h3>{r.titolo || r.recording_id}</h3>
                <div className="muted small">
                  {r.data} · Agente: {a.agente || 'n/d'}
                  {a.agente && a.agente_confidenza === 'bassa' && ' (confidenza bassa)'}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <CategoriaBadge categoria={r.categoria} />
                <div style={{ marginTop: 6 }}><CountPills verdi={c.verdi} gialli={c.gialli} rossi={c.rossi} /></div>
              </div>
            </div>

            <ScoreStrip verdi={c.verdi} gialli={c.gialli} rossi={c.rossi} />
            <p className="small" style={{ margin: '4px 0 0' }}>{a.sintesi}</p>
            <div className="small" style={{ marginTop: 4 }}>
              <span className="muted">Partecipanti:</span> <Chips items={a.partecipanti} />
              <span style={{ marginLeft: 10 }}>{ESITO_LABEL[a.esito]}</span>
            </div>

            <details style={{ marginTop: 10 }}>
              <summary className="small" style={{ cursor: 'pointer', color: 'var(--brown)', fontWeight: 700 }}>
                Dettaglio 12 passaggi
              </summary>
              <div className="passi">
                {a.passaggi.map((p) => (
                  <div className="passo" key={p.n}>
                    <span className={`dot-stato ${p.stato}`} />
                    <div>
                      <div><span className="n">{p.n}.</span> <span className="nome">{p.nome}</span></div>
                      <div className="nota">{p.nota}</div>
                    </div>
                  </div>
                ))}
              </div>
            </details>

            {a.esito_dettaglio && (
              <div className="small muted" style={{ marginTop: 8 }}>Esito: {a.esito_dettaglio}</div>
            )}

            {a.follow_up_consigliato && (
              <div style={{ marginTop: 8 }}>
                <div className="muted small">Follow-up consigliato</div>
                <CopyBox testo={a.follow_up_consigliato}>{a.follow_up_consigliato}</CopyBox>
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}
