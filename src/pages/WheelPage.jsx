import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import EditConfiguration from '../components/Configuration/EditConfiguration.jsx'
import ResultModal from '../components/Results/ResultModal.jsx'
import Wheel from '../components/Wheel/Wheel.jsx'
import { useWheelStore } from '../context/WheelContext.jsx'
import { calculateAngles } from '../utils/calculateAngles.js'
import { canSpin } from '../utils/validateConfiguration.js'
import { getElementsWithProportions } from '../services/wheelService.js'

function nextRotation(currentRotation, absoluteAlign, spins = 5) {
  const normalizedCurrent = ((currentRotation % 360) + 360) % 360
  const normalizedAlign = ((absoluteAlign % 360) + 360) % 360
  let delta = normalizedAlign - normalizedCurrent
  if (delta <= 0) delta += 360
  return currentRotation + spins * 360 + delta
}

function PencilIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 20h4.5L19 9.5 14.5 5 4 15.5V20z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M12.5 7.5l4 4" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

export default function WheelPage() {
  const {
    isEmpty,
    isConfigured,
    elements,
    validation,
    pendingDraw,
    decisionRequired,
    awaitingDecision,
    performDraw,
    markSpinFinished,
    validateDraw,
    invalidateDraw,
    addElement,
    updateElement,
    removeElement,
  } = useWheelStore()

  const [rotation, setRotation] = useState(() => {
    if (pendingDraw?.targetRotation == null) return 0
    return ((Number(pendingDraw.targetRotation) % 360) + 360) % 360
  })
  const [spinning, setSpinning] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [editOpen, setEditOpen] = useState(false)

  const angles = useMemo(() => calculateAngles(elements), [elements])
  const enriched = useMemo(() => getElementsWithProportions(elements), [elements])
  const drawable = canSpin(elements)

  useEffect(() => {
    if (!awaitingDecision || pendingDraw?.targetRotation == null) return
    setRotation(((Number(pendingDraw.targetRotation) % 360) + 360) % 360)
  }, [awaitingDecision, pendingDraw])

  function handleSpin() {
    if (spinning || decisionRequired || !drawable || editOpen) return

    const result = performDraw()
    if (!result.ok) {
      setFeedback({ tone: 'error', messages: result.errors })
      return
    }

    setFeedback(null)
    setSpinning(true)

    const align = result.draw.targetRotation % 360
    setRotation((current) => nextRotation(current, align, 5))
  }

  function handleSpinEnd() {
    if (!spinning) return
    setSpinning(false)
    markSpinFinished()
  }

  function handleValidate() {
    const result = validateDraw()
    if (!result.ok) {
      setFeedback({ tone: 'error', messages: result.errors })
      return
    }

    setFeedback({
      tone: 'success',
      messages: [
        `Tirage validé : prix « ${result.entry.prizeName || result.entry.elementName} » enregistré.`,
      ],
    })
  }

  function handleInvalidate() {
    const result = invalidateDraw()
    if (!result.ok) {
      setFeedback({ tone: 'error', messages: result.errors })
      return
    }

    setFeedback({
      tone: 'warning',
      messages: [
        `Tirage invalidé : prix « ${result.entry.prizeName || result.entry.elementName} » conservé dans l’historique.`,
      ],
    })
  }

  if (isEmpty || !isConfigured) {
    return (
      <section className="page">
        <div className="page-header">
          <div>
            <h1>Roue</h1>
            <p className="page-lead">Configurez d’abord des éléments valides pour lancer un tirage.</p>
          </div>
        </div>

        <div className="panel empty-panel">
          <h2>Roue indisponible</h2>
          <p>
            {isEmpty
              ? 'Aucun élément actif n’est défini. Passez par la configuration pour commencer.'
              : validation.errors[0] || 'La configuration actuelle est invalide.'}
          </p>
          <Link to="/" className="btn btn-primary">
            Aller à la configuration
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Roue</h1>
          <p className="page-lead">
            Tirage pondéré fata — après l’arrêt, validez ou invalidez immédiatement le prix tiré.
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setEditOpen(true)}
            disabled={spinning || decisionRequired}
            aria-label="Modifier la configuration"
            title="Modifier"
          >
            <PencilIcon />
            Modifier
          </button>
          <Link
            to="/historique"
            className={`btn btn-ghost ${decisionRequired ? 'is-disabled' : ''}`}
            onClick={(event) => {
              if (decisionRequired) event.preventDefault()
            }}
          >
            Historique
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSpin}
            disabled={spinning || decisionRequired || !drawable || editOpen}
          >
            {spinning ? 'Tirage…' : 'Lancer la roue'}
          </button>
        </div>
      </div>

      {feedback && (
        <div className={`feedback feedback-${feedback.tone}`} role="status">
          {feedback.messages.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}

      {!drawable && (
        <div className="feedback feedback-warning" role="status">
          <p>
            Tous les éléments sont épuisés. Réapprovisionnez-les via l’icône crayon pour les
            réintégrer à la roue.
          </p>
        </div>
      )}

      <div className="wheel-layout">
        <div className="panel wheel-panel">
          <Wheel
            angles={angles}
            rotation={rotation}
            spinning={spinning}
            onSpinEnd={handleSpinEnd}
          />
        </div>

        <div className="wheel-side">
          <div className="panel">
            <h2>Quantités restantes</h2>
            <ul className="quantity-list">
              {enriched.map((element) => (
                <li key={element.id} className={element.active ? '' : 'is-exhausted'}>
                  <span className="swatch" style={{ background: element.color }} />
                  <span className="legend-name">
                    {element.name}
                    {!element.active ? ' · épuisé' : ''}
                  </span>
                  <strong>
                    {element.remainingQuantity}
                    <span className="muted"> / {element.initialQuantity}</span>
                  </strong>
                  <span className="qty-proportion">{Number(element.proportion).toFixed(1)} %</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="panel">
            <h2>Contrôles</h2>
            <p className="muted">
              Dès que la roue s’arrête, le prix tiré doit être validé ou invalidé. Aucune autre action
              n’est possible avant cette décision.
            </p>
            <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setEditOpen(true)}
                disabled={spinning || decisionRequired}
              >
                <PencilIcon />
                Éditer
              </button>
              <Link
                to="/"
                className={`btn btn-ghost ${decisionRequired ? 'is-disabled' : ''}`}
                onClick={(event) => {
                  if (decisionRequired) event.preventDefault()
                }}
              >
                Configuration
              </Link>
            </div>
          </div>
        </div>
      </div>

      {awaitingDecision && pendingDraw && (
        <ResultModal
          draw={pendingDraw}
          busy={spinning}
          onValidate={handleValidate}
          onInvalidate={handleInvalidate}
        />
      )}

      {editOpen && !decisionRequired && (
        <EditConfiguration
          elements={elements}
          addElement={addElement}
          updateElement={updateElement}
          removeElement={removeElement}
          onClose={() => setEditOpen(false)}
          locked={false}
        />
      )}
    </section>
  )
}
