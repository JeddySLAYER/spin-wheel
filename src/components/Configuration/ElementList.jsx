import { BEHAVIORS, DISTRIBUTION_MODES } from '../../utils/defaults.js'

function modeLabel(mode) {
  return mode === DISTRIBUTION_MODES.FIXED ? 'Fixe' : 'Variable'
}

function behaviorLabel(behavior) {
  return behavior === BEHAVIORS.REDISTRIBUTE ? 'Redistribution' : 'Conservation'
}

export default function ElementList({ items, onEdit, onDelete }) {
  if (!items.length) {
    return null
  }

  return (
    <div className="element-list">
      {items.map((element) => (
        <article key={element.id} className="element-card">
          <div className="element-card-main">
            <span className="swatch" style={{ background: element.color }} aria-hidden />
            <div>
              <h3>{element.name}</h3>
              <p className="muted">
                {modeLabel(element.distributionMode)}
                {element.distributionMode === DISTRIBUTION_MODES.FIXED
                  ? ` · ${element.fixedProportion}% · ${behaviorLabel(element.behavior)}`
                  : ''}
              </p>
            </div>
          </div>

          <dl className="element-meta">
            <div>
              <dt>Restante</dt>
              <dd>
                {element.remainingQuantity}
                <span className="muted"> / {element.initialQuantity}</span>
              </dd>
            </div>
            <div>
              <dt>Proportion</dt>
              <dd>{Number(element.proportion || 0).toFixed(2)} %</dd>
            </div>
            <div>
              <dt>Statut</dt>
              <dd>{element.active ? 'Actif' : 'Épuisé'}</dd>
            </div>
          </dl>

          <div className="element-actions">
            <button type="button" className="btn btn-ghost" onClick={() => onEdit(element)}>
              Modifier
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => onDelete(element)}
            >
              Supprimer
            </button>
          </div>
        </article>
      ))}
    </div>
  )
}
