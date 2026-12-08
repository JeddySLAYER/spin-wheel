import { useState } from 'react'

export default function SavedConfigurations({
  configurations = [],
  activeConfigurationId = null,
  canSave = false,
  onSave,
  onRestore,
  onDelete,
}) {
  const [name, setName] = useState('')
  const [note, setNote] = useState('')

  function handleSave(event) {
    event.preventDefault()
    const result = onSave(name, { note })
    if (result?.ok) {
      setName('')
      setNote('')
    }
  }

  return (
    <div className="panel saved-configs-panel">
      <h2>Configurations sauvegardées</h2>
      <p className="muted">
        Enregistrez une roue pour la réutiliser plus tard et relancer des tirages avec la même
        configuration.
      </p>

      <form className="saved-config-form" onSubmit={handleSave}>
        <label className="field">
          <span>Nom de la configuration</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ex. Soirée du 8 décembre"
            disabled={!canSave}
          />
        </label>
        <label className="field">
          <span>Note (optionnel)</span>
          <input
            type="text"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Précisions éventuelles"
            disabled={!canSave}
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={!canSave || !name.trim()}>
          Sauvegarder la config actuelle
        </button>
      </form>

      {configurations.length === 0 ? (
        <p className="muted empty-history">Aucune configuration sauvegardée pour le moment.</p>
      ) : (
        <ul className="saved-config-list">
          {configurations.map((item) => {
            const isActive = item.id === activeConfigurationId
            return (
              <li key={item.id} className={`saved-config-card ${isActive ? 'is-active' : ''}`}>
                <div className="saved-config-main">
                  <div>
                    <h3>
                      {item.name}
                      {isActive ? <span className="active-tag">active</span> : null}
                    </h3>
                    <p className="muted">
                      {item.date} {item.time} · {item.elementCount} élément(s) ·{' '}
                      {item.totalRemaining} quantité(s) restante(s)
                    </p>
                    {item.note ? <p className="saved-config-note">{item.note}</p> : null}
                  </div>
                </div>

                <div className="saved-config-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => onRestore(item.id, 'snapshot')}
                    title="Restaurer l’état exact sauvegardé"
                  >
                    Restaurer
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => onRestore(item.id, 'initial')}
                    title="Restaurer avec les quantités initiales"
                  >
                    Quantités initiales
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => onDelete(item.id, item.name)}
                  >
                    Supprimer
                  </button>
                </div>

                {item.elements?.length > 0 && (
                  <ul className="saved-config-prizes">
                    {item.elements.map((element) => (
                      <li key={element.id}>
                        <span className="swatch" style={{ background: element.color }} />
                        <span>{element.name}</span>
                        <strong>
                          {element.remainingQuantity}/{element.initialQuantity}
                        </strong>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
