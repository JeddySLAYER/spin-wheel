import { useMemo, useState } from 'react'
import ElementForm from './ElementForm.jsx'
import ElementList from './ElementList.jsx'
import ProportionPreview from './ProportionPreview.jsx'
import {
  getEmptyElementDraft,
  getElementsWithProportions,
} from '../../services/wheelService.js'
import { CHANGE_SOURCES } from '../../utils/defaults.js'
import { validateConfiguration } from '../../utils/validateConfiguration.js'

const LIVE_EDIT = { source: CHANGE_SOURCES.LIVE }

export default function EditConfiguration({
  elements,
  addElement,
  updateElement,
  removeElement,
  onClose,
  locked = false,
}) {
  const [draft, setDraft] = useState(() => getEmptyElementDraft(elements))
  const [editingId, setEditingId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const enriched = useMemo(() => getElementsWithProportions(elements), [elements])
  const validation = useMemo(() => validateConfiguration(elements), [elements])

  function showResult(result, successMessage) {
    if (!result.ok) {
      setFeedback({ tone: 'error', messages: result.errors })
      return
    }
    setFeedback({
      tone: result.warnings?.length ? 'warning' : 'success',
      messages: [successMessage, ...(result.warnings || [])],
    })
  }

  function resetForm(nextElements = elements) {
    setEditingId(null)
    setDraft(getEmptyElementDraft(nextElements))
  }

  function handleSubmit(formValue) {
    if (locked) return

    if (editingId) {
      const result = updateElement(editingId, formValue, LIVE_EDIT)
      showResult(result, `« ${formValue.name} » mis à jour.`)
      if (result.ok) resetForm(result.data.elements)
      return
    }

    const result = addElement(formValue, LIVE_EDIT)
    showResult(result, `« ${formValue.name} » ajouté.`)
    if (result.ok) resetForm(result.data.elements)
  }

  function handleEdit(element) {
    if (locked) return
    setEditingId(element.id)
    setDraft({
      id: element.id,
      name: element.name,
      initialQuantity: element.initialQuantity,
      remainingQuantity: element.remainingQuantity,
      distributionMode: element.distributionMode,
      behavior: element.behavior,
      fixedProportion: element.fixedProportion,
      color: element.color,
    })
    setFeedback(null)
  }

  function handleDelete(element) {
    if (locked) return
    const confirmed = window.confirm(`Supprimer « ${element.name} » ?`)
    if (!confirmed) return

    const result = removeElement(element.id, LIVE_EDIT)
    showResult(result, `« ${element.name} » supprimé.`)
    if (result.ok && editingId === element.id) {
      resetForm(result.data.elements)
    }
  }

  return (
    <div className="edit-drawer-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="edit-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-drawer-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="edit-drawer-header">
          <div>
            <p className="modal-eyebrow">Modification</p>
            <h2 id="edit-drawer-title">Éditer la roue fata</h2>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Fermer">
            Fermer
          </button>
        </div>

        {locked && (
          <div className="feedback feedback-warning" role="status">
            <p>Terminez le tirage en cours (valider ou invalider) avant de modifier la configuration.</p>
          </div>
        )}

        {feedback && (
          <div className={`feedback feedback-${feedback.tone}`} role="status">
            {feedback.messages.map((message) => (
              <p key={message}>{message}</p>
            ))}
          </div>
        )}

        {!locked && elements.length > 0 && !validation.valid && (
          <div className="feedback feedback-error" role="alert">
            {validation.errors.map((message) => (
              <p key={message}>{message}</p>
            ))}
          </div>
        )}

        <div className={`edit-drawer-body ${locked ? 'is-locked' : ''}`}>
          <div className="panel">
            <fieldset disabled={locked} className="edit-fieldset">
              <ElementForm
                value={draft}
                onChange={setDraft}
                onSubmit={handleSubmit}
                onCancel={editingId ? () => resetForm() : null}
                title={editingId ? 'Modifier l’élément' : 'Ajouter un élément'}
                submitLabel={editingId ? 'Enregistrer' : 'Ajouter'}
              />
            </fieldset>
          </div>

          <ProportionPreview items={enriched} />

          <div className="panel">
            <h2>Éléments ({elements.length})</h2>
            <p className="muted">
              Les éléments à quantité 0 disparaissent de la roue et peuvent y revenir après
              réapprovisionnement.
            </p>
            <ElementList
              items={enriched}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </div>
        </div>
      </aside>
    </div>
  )
}
