import { useEffect } from 'react'
import { playResultSound } from '../../utils/playResultSound.js'
import CelebrationFx from './CelebrationFx.jsx'

export default function ResultModal({ draw, busy = false, onValidate, onInvalidate }) {
  useEffect(() => {
    if (!draw) return undefined
    playResultSound()
    return undefined
  }, [draw?.id])

  if (!draw) return null

  const prizeName = draw.elementName || draw.prizeName || 'prix'

  return (
    <div className="modal-backdrop modal-backdrop-blocking modal-backdrop-result" role="presentation">
      <CelebrationFx />
      <div
        className="modal-card modal-card-result"
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
      >
        <p className="modal-eyebrow">Bravo</p>
        <h2 id="result-title" className="modal-title modal-title-result">
          Vous avez remporté un(e)
        </h2>
        <p className="result-prize">
          <span className="swatch" style={{ background: draw.color }} />
          <strong>{prizeName}</strong>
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
