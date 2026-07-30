// Piccoli componenti UI riutilizzati dalle viste.
import React, { useState } from 'react'
import { CATEGORIA_LABEL } from '../logic/constants.js'

export function CategoriaBadge({ categoria }) {
  return <span className={`badge cat-${categoria}`}>{CATEGORIA_LABEL[categoria] || categoria}</span>
}

export function ConfidenzaBadge({ confidenza }) {
  return <span className={`badge conf-${confidenza}`}>confidenza {confidenza}</span>
}

export function StatoBadge({ stato }) {
  const label = stato === 'da_rivedere' ? 'Da rivedere' : 'Elaborato'
  return <span className={`badge stato-${stato}`}>{label}</span>
}

// Striscia proporzionale verde/giallo/rosso.
export function ScoreStrip({ verdi, gialli, rossi }) {
  const tot = Math.max(1, verdi + gialli + rossi)
  const seg = (n, cls) => n > 0 && (
    <span className="seg" style={{ background: `var(--${cls})`, width: `${(n / tot) * 100}%` }} />
  )
  return (
    <div className="score-strip">
      {seg(verdi, 'verde')}
      {seg(gialli, 'giallo')}
      {seg(rossi, 'rosso')}
    </div>
  )
}

export function CountPills({ verdi, gialli, rossi }) {
  return (
    <div style={{ display: 'flex', gap: 12 }}>
      <span className="count-pill"><span className="dot-stato verde" /> {verdi}</span>
      <span className="count-pill"><span className="dot-stato giallo" /> {gialli}</span>
      <span className="count-pill"><span className="dot-stato rosso" /> {rossi}</span>
    </div>
  )
}

// Box con testo copiabile (messaggi post-call / follow-up).
export function CopyBox({ children, testo }) {
  const [copied, setCopied] = useState(false)
  const copia = async () => {
    try {
      await navigator.clipboard.writeText(testo)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="copybox">
      <button className="copybtn" onClick={copia}>{copied ? '✓ copiato' : 'copia'}</button>
      {children}
    </div>
  )
}

export function Chips({ items }) {
  if (!items || !items.length) return <span className="muted small">—</span>
  return <span>{items.map((it, i) => <span className="chip" key={i}>{it}</span>)}</span>
}
