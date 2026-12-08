export default function ResultModal({ draw, busy = false, onValidate, onInvalidate }) {
  if (!draw) return null

  return (
    <div className="modal-backdrop modal-backdrop-blocking" role="presentation">
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
      >
        <p className="modal-eyebrow">Prix tiré</p>
        <h2 id="result-title" className="modal-title">
          <span className="swatch" style={{ background: draw.color }} />
          {draw.elementName}
        </h2>
        <p className="muted">
          Proportion au moment du tirage : <strong>{Number(draw.proportion).toFixed(2)} %</strong>
        </p>
        <p className="muted">Tirage n° {draw.number}</p>
        <p className="modal-lock-hint">
          Validez ou invalidez ce résultat pour enregistrer le tirage et continuer.
        </p>

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onInvalidate}
            disabled={busy}
          >
            Invalider
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onValidate}
            disabled={busy}
          >
            Valider
          </button>
        </div>
      </div>
    </div>
  )
}
