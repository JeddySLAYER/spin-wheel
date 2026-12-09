import { BEHAVIORS, DISTRIBUTION_MODES } from '../../utils/defaults.js'

export default function ElementForm({
  value,
  onChange,
  onSubmit,
  onCancel,
  submitLabel = 'Enregistrer',
  title = 'Élément',
}) {
  const isFixed = value.distributionMode === DISTRIBUTION_MODES.FIXED
  const isEditing = Boolean(value.id)

  function update(field, next) {
    onChange({ ...value, [field]: next })
  }

  function handleQuantityChange(field, raw) {
    const numeric = raw === '' ? '' : Math.max(0, Number(raw))
    const next = { ...value, [field]: numeric }

    // À la création, la restante suit toujours l’initiale (pas de saisie séparée).
    if (field === 'initialQuantity' && !isEditing) {
      next.remainingQuantity = numeric
    }

    onChange(next)
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!isEditing) {
      const initialQuantity = Number(value.initialQuantity) || 0
      onSubmit({ ...value, remainingQuantity: initialQuantity })
      return
    }
    onSubmit(value)
  }

  return (
    <form className="element-form" onSubmit={handleSubmit}>
      <div className="form-header">
        <h2>{title}</h2>
      </div>

      <div className="form-grid">
        <label className="field">
          <span>Nom</span>
          <input
            type="text"
            value={value.name}
            onChange={(event) => update('name', event.target.value)}
            placeholder="Ex. Cadeau A"
            required
          />
        </label>

        <label className="field">
          <span>Couleur du segment</span>
          <input
            type="color"
            value={value.color}
            onChange={(event) => update('color', event.target.value)}
            className="color-input"
          />
        </label>

        <label className="field">
          <span>Quantité initiale</span>
          <input
            type="number"
            min="0"
            step="1"
            value={value.initialQuantity}
            onChange={(event) => handleQuantityChange('initialQuantity', event.target.value)}
            required
          />
        </label>

        {isEditing && (
          <label className="field">
            <span>Quantité restante</span>
            <input
              type="number"
              min="0"
              step="1"
              value={value.remainingQuantity}
              onChange={(event) => handleQuantityChange('remainingQuantity', event.target.value)}
              required
            />
          </label>
        )}

        <label className="field">
          <span>Mode de répartition</span>
          <select
            value={value.distributionMode}
            onChange={(event) => update('distributionMode', event.target.value)}
          >
            <option value={DISTRIBUTION_MODES.VARIABLE}>Variable</option>
            <option value={DISTRIBUTION_MODES.FIXED}>Fixe</option>
          </select>
        </label>

        <label className="field">
          <span>Comportement</span>
          <select
            value={value.behavior}
            onChange={(event) => update('behavior', event.target.value)}
            disabled={!isFixed}
          >
            <option value={BEHAVIORS.CONSERVE}>Conservation</option>
            <option value={BEHAVIORS.REDISTRIBUTE}>Redistribution</option>
          </select>
        </label>

        {isFixed && (
          <label className="field field-span">
            <span>Proportion fixe (%)</span>
            <input
              type="number"
              min="0.01"
              max="100"
              step="0.01"
              value={value.fixedProportion}
              onChange={(event) => update('fixedProportion', Number(event.target.value))}
              required
            />
          </label>
        )}
      </div>

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Annuler
          </button>
        )}
        <button type="submit" className="btn btn-primary">
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
