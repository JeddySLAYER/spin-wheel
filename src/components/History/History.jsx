import { useMemo, useState } from 'react'
import { DRAW_STATUS } from '../../utils/defaults.js'
import ChangeLogItem from './ChangeLogItem.jsx'
import HistoryItem from './HistoryItem.jsx'

const FILTERS = [
  { id: 'all', label: 'Tous' },
  { id: DRAW_STATUS.VALIDATED, label: 'Validés' },
  { id: DRAW_STATUS.INVALIDATED, label: 'Invalidés' },
]

export default function History({ drawHistory = [], changeLog = [] }) {
  const [filter, setFilter] = useState('all')

  const validatedCount = drawHistory.filter((item) => item.status === DRAW_STATUS.VALIDATED).length
  const invalidatedCount = drawHistory.filter(
    (item) => item.status === DRAW_STATUS.INVALIDATED,
  ).length

  const filteredDraws = useMemo(() => {
    if (filter === 'all') return drawHistory
    return drawHistory.filter((item) => item.status === filter)
  }, [drawHistory, filter])

  const frequency = useMemo(() => {
    const all = new Map()
    const validated = new Map()

    drawHistory.forEach((entry) => {
      const key = entry.prizeName || entry.elementName || '—'
      all.set(key, (all.get(key) || 0) + 1)
      if (entry.status === DRAW_STATUS.VALIDATED) {
        validated.set(key, (validated.get(key) || 0) + 1)
      }
    })

    const rank = (map) =>
      [...map.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)

    return {
      all: rank(all),
      validated: rank(validated),
    }
  }, [drawHistory])

  return (
    <div className="history-layout">
      <section className="panel history-draws-panel">
        <div className="history-section-header">
          <div>
            <h2>Tirages</h2>
            <p className="muted">
              Chaque ligne montre le prix tiré, qu’il ait été validé ou invalidé.
            </p>
          </div>
        </div>

        <dl className="stat-list history-stats history-stats-3">
          <div>
            <dt>Total</dt>
            <dd>{drawHistory.length}</dd>
          </div>
          <div>
            <dt>Validés</dt>
            <dd>{validatedCount}</dd>
          </div>
          <div>
            <dt>Invalidés</dt>
            <dd>{invalidatedCount}</dd>
          </div>
        </dl>

        <div className="filter-row" role="tablist" aria-label="Filtrer les tirages">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`btn btn-ghost filter-chip ${filter === item.id ? 'is-active' : ''}`}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {filteredDraws.length === 0 ? (
          <p className="muted empty-history">Aucun tirage pour ce filtre.</p>
        ) : (
          <div className="draw-card-list">
            {filteredDraws.map((entry) => (
              <HistoryItem key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </section>

      <aside className="history-side">
        <section className="panel">
          <h2>Prix les plus sortis</h2>
          <p className="muted">Tous les tirages, validés et invalidés.</p>

          {frequency.all.length === 0 ? (
            <p className="muted empty-history">Pas encore de tirage.</p>
          ) : (
            <ul className="frequency-list">
              {frequency.all.map(([name, count]) => (
                <li key={name}>
                  <span className="frequency-prize">{name}</span>
                  <strong>{count}</strong>
                </li>
              ))}
            </ul>
          )}

          {frequency.validated.length > 0 && (
            <>
              <h3 className="frequency-subtitle">Validés uniquement</h3>
              <ul className="frequency-list">
                {frequency.validated.map(([name, count]) => (
                  <li key={`v-${name}`}>
                    <span className="frequency-prize">{name}</span>
                    <strong>{count}</strong>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="panel">
          <h2>Journal des modifications</h2>
          <p className="muted">
            Trace distincte des changements manuels de configuration.
          </p>

          {changeLog.length === 0 ? (
            <p className="muted empty-history">Aucune modification manuelle enregistrée.</p>
          ) : (
            <div className="changelog-list">
              {changeLog.map((entry) => (
                <ChangeLogItem key={entry.id} entry={entry} />
              ))}
            </div>
          )}
        </section>
      </aside>
    </div>
  )
}
