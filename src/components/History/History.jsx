import { useMemo, useState } from 'react'
import { CHANGE_SOURCES, DRAW_STATUS } from '../../utils/defaults.js'
import ChangeLogItem from './ChangeLogItem.jsx'
import HistoryItem from './HistoryItem.jsx'

const FILTERS = [
  { id: 'all', label: 'Tous' },
  { id: DRAW_STATUS.VALIDATED, label: 'Validés' },
  { id: DRAW_STATUS.INVALIDATED, label: 'Invalidés' },
]

export default function History({
  drawHistory = [],
  changeLog = [],
  savedConfigurations = [],
}) {
  const [filter, setFilter] = useState('all')

  const validatedCount = drawHistory.filter((item) => item.status === DRAW_STATUS.VALIDATED).length
  const invalidatedCount = drawHistory.filter(
    (item) => item.status === DRAW_STATUS.INVALIDATED,
  ).length

  const filteredDraws = useMemo(() => {
    if (filter === 'all') return drawHistory
    return drawHistory.filter((item) => item.status === filter)
  }, [drawHistory, filter])

  const liveChanges = useMemo(
    () => changeLog.filter((entry) => entry.source === CHANGE_SOURCES.LIVE),
    [changeLog],
  )

  return (
    <div className="history-layout">
      <section className="panel history-draws-panel">
        <div className="history-section-header">
          <div>
            <h2>Tirages</h2>
            <p className="muted">
              Résultats obtenus, qu’ils aient été validés ou invalidés.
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
          <h2>Roues configurées</h2>
          <p className="muted">Configurations sauvegardées et réutilisables.</p>

          {savedConfigurations.length === 0 ? (
            <p className="muted empty-history">Aucune roue sauvegardée pour le moment.</p>
          ) : (
            <ul className="history-config-list">
              {savedConfigurations.map((item) => (
                <li key={item.id} className="history-config-card">
                  <div>
                    <strong>{item.name}</strong>
                    <p className="muted">
                      {item.date} {item.time} · {item.elementCount} élément(s) ·{' '}
                      {item.totalRemaining} quantité(s)
                    </p>
                    {item.note ? <p className="history-config-note">{item.note}</p> : null}
                  </div>
                  {item.elements?.length > 0 && (
                    <ul className="history-config-prizes">
                      {item.elements.map((element) => (
                        <li key={element.id}>
                          <span
                            className="draw-result-swatch"
                            style={{ background: element.color }}
                            aria-hidden
                          />
                          <span>{element.name}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <h2>Modifications en plein tirage</h2>
          <p className="muted">
            Changements faits depuis la roue (icône crayon), hors configuration initiale.
          </p>

          {liveChanges.length === 0 ? (
            <p className="muted empty-history">Aucune modification en cours de session.</p>
          ) : (
            <div className="changelog-list">
              {liveChanges.map((entry) => (
                <ChangeLogItem key={entry.id} entry={entry} />
              ))}
            </div>
          )}
        </section>
      </aside>
    </div>
  )
}
