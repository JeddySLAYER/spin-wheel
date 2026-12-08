import { DRAW_STATUS } from '../../utils/defaults.js'

function statusLabel(status) {
  if (status === DRAW_STATUS.VALIDATED) return 'Validé'
  if (status === DRAW_STATUS.INVALIDATED) return 'Invalidé'
  return status
}

function statusHint(status) {
  if (status === DRAW_STATUS.VALIDATED) {
    return 'Quantité décrémentée'
  }
  if (status === DRAW_STATUS.INVALIDATED) {
    return 'Sans impact sur les quantités — le prix tiré reste visible'
  }
  return ''
}

export default function HistoryItem({ entry }) {
  const prize = entry.prizeName || entry.elementName || '—'

  return (
    <article className={`draw-card status-${entry.status}`}>
      <div className="draw-card-top">
        <span className="draw-number">Tirage #{entry.number}</span>
        <span className={`status-pill status-${entry.status}`}>{statusLabel(entry.status)}</span>
      </div>

      <div className="draw-result">
        <span
          className="draw-result-swatch"
          style={{ background: entry.color || '#888' }}
          aria-hidden
        />
        <div className="draw-result-copy">
          <p className="draw-result-label">Prix tiré</p>
          <h3 className="draw-result-name">{prize}</h3>
        </div>
      </div>

      <dl className="draw-meta">
        <div>
          <dt>Date</dt>
          <dd>{entry.date}</dd>
        </div>
        <div>
          <dt>Heure</dt>
          <dd>{entry.time}</dd>
        </div>
        <div>
          <dt>Proportion</dt>
          <dd>{Number(entry.proportion || 0).toFixed(2)} %</dd>
        </div>
        {entry.status === DRAW_STATUS.VALIDATED && entry.remainingAfter != null && (
          <div>
            <dt>Reste après</dt>
            <dd>{entry.remainingAfter}</dd>
          </div>
        )}
      </dl>

      <p className="draw-hint muted">{statusHint(entry.status)}</p>
    </article>
  )
}
