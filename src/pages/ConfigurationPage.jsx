import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ElementForm from '../components/Configuration/ElementForm.jsx'
import ElementList from '../components/Configuration/ElementList.jsx'
import ProportionPreview from '../components/Configuration/ProportionPreview.jsx'
import SavedConfigurations from '../components/Configuration/SavedConfigurations.jsx'
import { useWheelStore } from '../context/WheelContext.jsx'
import {
  getEmptyElementDraft,
  getElementsWithProportions,
} from '../services/wheelService.js'
import { validateConfiguration } from '../utils/validateConfiguration.js'

export default function ConfigurationPage() {
  const {
    elements,
    isEmpty,
    addElement,
    updateElement,
    removeElement,
    resetConfiguration,
    saveConfiguration,
    restoreConfiguration,
    deleteSavedConfiguration,
    savedConfigurations,
    config,
    decisionRequired,
  } = useWheelStore()
  const [draft, setDraft] = useState(() => getEmptyElementDraft(elements))
  const [editingId, setEditingId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const enriched = useMemo(() => getElementsWithProportions(elements), [elements])
  const validation = useMemo(() => validateConfiguration(elements), [elements])
  const canAccessWheel = !isEmpty && validation.valid

  function showResult(result, successMessage) {
    if (!result.ok) {
      setFeedback({ tone: 'error', messages: result.errors })
      return false
    }

    const messages = [successMessage, ...(result.warnings || [])]
    setFeedback({ tone: result.warnings?.length ? 'warning' : 'success', messages })
    return true
  }

  function resetForm(nextElements = elements) {
    setEditingId(null)
    setDraft(getEmptyElementDraft(nextElements))
  }

  function handleSubmit(formValue) {
    if (editingId) {
      const result = updateElement(editingId, formValue)
      if (showResult(result, `« ${formValue.name} » mis à jour.`)) {
        resetForm(result.data.elements)
      }
      return
    }

    const result = addElement(formValue)
    if (showResult(result, `« ${formValue.name} » ajouté.`)) {
      resetForm(result.data.elements)
    }
  }

  function handleEdit(element) {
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
    const confirmed = window.confirm(`Supprimer « ${element.name} » ?`)
    if (!confirmed) return

    const result = removeElement(element.id)
    if (showResult(result, `« ${element.name} » supprimé.`) && editingId === element.id) {
      resetForm(result.data.elements)
    }
  }

  function handleReset() {
    if (decisionRequired) {
      setFeedback({
        tone: 'error',
        messages: ['Terminez d’abord le tirage en cours.'],
      })
      return
    }

    const confirmed = window.confirm(
      'Réinitialiser la configuration active et l’historique des tirages ? Les configurations sauvegardées seront conservées.',
    )
    if (!confirmed) return

    const result = resetConfiguration()
    if (showResult(result, 'Configuration active réinitialisée.')) {
      resetForm([])
    }
  }

  function handleSaveConfiguration(name, options) {
    const result = saveConfiguration(name, options)
    showResult(result, `Configuration « ${name.trim()} » sauvegardée.`)
    return result
  }

  function handleRestoreConfiguration(configurationId, mode) {
    const modeLabel =
      mode === 'initial'
        ? 'avec les quantités initiales'
        : 'avec l’état sauvegardé (quantités restantes)'

    const confirmed = window.confirm(
      `Restaurer cette configuration ${modeLabel} ? La roue actuelle sera remplacée. L’historique des tirages reste intact.`,
    )
    if (!confirmed) return

    const result = restoreConfiguration(configurationId, mode)
    if (showResult(result, `Configuration « ${result.configuration?.name} » restaurée.`)) {
      resetForm(result.data.elements)
    }
  }

  function handleDeleteConfiguration(configurationId, configurationName) {
    const confirmed = window.confirm(`Supprimer la configuration « ${configurationName} » ?`)
    if (!confirmed) return

    const result = deleteSavedConfiguration(configurationId)
    showResult(result, `Configuration « ${configurationName} » supprimée.`)
  }

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Configuration</h1>
          <p className="page-lead">
            Définissez les éléments de la roue fata, puis sauvegardez la config pour la réutiliser
            lors de prochains tirages.
            {config?.activeConfigurationName
              ? ` Config active : « ${config.activeConfigurationName} ».`
              : ''}
          </p>
        </div>
        <div className="page-header-actions">
          {!isEmpty && (
            <button type="button" className="btn btn-ghost" onClick={handleReset}>
              Réinitialiser
            </button>
          )}
          {canAccessWheel ? (
            <Link to="/roue" className="btn btn-primary">
              Accéder à la roue
            </Link>
          ) : (
            <span className="btn btn-primary is-disabled" aria-disabled="true">
              Accéder à la roue
            </span>
          )}
        </div>
      </div>

      {feedback && (
        <div className={`feedback feedback-${feedback.tone}`} role="status">
          {feedback.messages.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}

      {!isEmpty && !validation.valid && (
        <div className="feedback feedback-error" role="alert">
          {validation.errors.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}

      {!isEmpty && validation.warnings.length > 0 && validation.valid && (
        <div className="feedback feedback-warning" role="status">
          {validation.warnings.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}

      <div className="config-layout">
        <div className="panel">
          <ElementForm
            value={draft}
            onChange={setDraft}
            onSubmit={handleSubmit}
            onCancel={editingId ? () => resetForm() : null}
            title={editingId ? 'Modifier l’élément' : 'Ajouter un élément'}
            submitLabel={editingId ? 'Enregistrer' : 'Ajouter'}
          />
        </div>

        <div className="config-side">
          <ProportionPreview items={enriched} />

          <div className="panel">
            <h2>Éléments ({elements.length})</h2>
            {isEmpty ? (
              <div className="empty-panel">
                <p className="muted">
                  La roue démarre vide. Ajoutez un premier élément, ou restaurez une ancienne
                  configuration.
                </p>
              </div>
            ) : (
              <ElementList items={enriched} onEdit={handleEdit} onDelete={handleDelete} />
            )}
          </div>
        </div>
      </div>

      <SavedConfigurations
        configurations={savedConfigurations}
        activeConfigurationId={config?.activeConfigurationId}
        canSave={canAccessWheel && !decisionRequired}
        onSave={handleSaveConfiguration}
        onRestore={handleRestoreConfiguration}
        onDelete={handleDeleteConfiguration}
      />
    </section>
  )
}
