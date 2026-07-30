import React, { useEffect, useMemo, useState } from 'react'
import { caricaEElabora, MODE } from './lib/dataSource.js'
import FeedView from './views/FeedView.jsx'
import RiunioniView from './views/RiunioniView.jsx'
import AcquisizioniView from './views/AcquisizioniView.jsx'
import LeadView from './views/LeadView.jsx'
import AgentiView from './views/AgentiView.jsx'

const NAV = [
  { id: 'feed', label: 'Feed', ico: '🗂️', comp: FeedView },
  { id: 'riunioni', label: 'Riunioni', ico: '👥', comp: RiunioniView },
  { id: 'acquisizioni', label: 'Acquisizioni/Vendite', ico: '🚦', comp: AcquisizioniView },
  { id: 'lead', label: 'Lead', ico: '🎯', comp: LeadView },
  { id: 'agenti', label: 'Per agente', ico: '📊', comp: AgentiView },
]

export default function App() {
  const [view, setView] = useState('feed')
  const [records, setRecords] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    caricaEElabora()
      .then((r) => { if (alive) setRecords(r) })
      .catch((e) => { if (alive) setError(e.message || String(e)) })
    return () => { alive = false }
  }, [])

  const Current = useMemo(() => NAV.find((n) => n.id === view)?.comp || FeedView, [view])

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="dots">
            <span className="dot" style={{ background: 'var(--accent)' }} />
            <span className="dot" style={{ background: 'var(--giallo)' }} />
            <span className="dot" style={{ background: 'var(--rosso)' }} />
          </span>
          Plaud
        </div>
        {NAV.map((n) => (
          <button
            key={n.id}
            className={`nav-item ${view === n.id ? 'active' : ''}`}
            onClick={() => setView(n.id)}
          >
            <span className="ico">{n.ico}</span> {n.label}
          </button>
        ))}
        <div className="sidebar-foot">
          Immobiliare De Tanti
          <div className="mode-pill">{MODE === 'supabase' ? 'SUPABASE' : 'DEMO'}</div>
        </div>
      </aside>

      <main className="main">
        {error && <div className="callout warn"><strong>Errore nel caricamento</strong>{error}</div>}
        {records === null && !error && <div className="loading">Caricamento e classificazione…</div>}
        {records && <Current records={records} />}
      </main>
    </div>
  )
}
