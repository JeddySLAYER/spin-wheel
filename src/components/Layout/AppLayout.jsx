import { NavLink, Outlet } from 'react-router-dom'
import { useRef, useState } from 'react'
import { useTheme } from '../../context/ThemeContext.jsx'
import { useWheelStore } from '../../context/WheelContext.jsx'

export default function AppLayout() {
  const { exportJson, importJson, decisionRequired, awaitingDecision, isEmpty } = useWheelStore()
  const { theme, toggleTheme, logoSrc } = useTheme()
  const fileInputRef = useRef(null)
  const [toast, setToast] = useState(null)

  function showToast(tone, message) {
    setToast({ tone, message })
    window.setTimeout(() => setToast(null), 3200)
  }

  function handleExport() {
    try {
      const filename = exportJson()
      showToast('success', `Export réussi : ${filename || 'fichier JSON'}`)
    } catch (error) {
      showToast('error', error.message || 'Export impossible.')
    }
  }

  async function handleImport(event) {
    const file = event.target.files?.[0]
    if (!file) return

    const confirmed = window.confirm(
      'Importer ce fichier remplacera la configuration, l’historique des tirages et le journal actuels. Continuer ?',
    )
    if (!confirmed) {
      event.target.value = ''
      return
    }

    try {
      await importJson(file)
      showToast('success', `Import réussi : ${file.name}`)
    } catch (error) {
      showToast('error', error.message || 'Import impossible.')
    } finally {
      event.target.value = ''
    }
  }

  return (
    <div className={`app-shell ${decisionRequired ? 'decision-lock' : ''}`}>
      <header className="app-header">
        <div className="brand">
          <img src={logoSrc} alt="fata" className="brand-logo" />
          <div className="brand-copy">
            <p className="brand-eyebrow">fata</p>
            <p className="brand-subtitle">Dynamic Spin Wheel</p>
          </div>
        </div>

        <nav className="app-nav" aria-label="Navigation principale">
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            onClick={(event) => {
              if (decisionRequired) event.preventDefault()
            }}
            aria-disabled={decisionRequired}
          >
            Configuration
          </NavLink>
          <NavLink
            to="/roue"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            onClick={(event) => {
              if (decisionRequired) event.preventDefault()
            }}
            aria-disabled={decisionRequired}
          >
            Roue
          </NavLink>
          <NavLink
            to="/historique"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            onClick={(event) => {
              if (decisionRequired) event.preventDefault()
            }}
            aria-disabled={decisionRequired}
          >
            Historique
          </NavLink>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={toggleTheme}
            disabled={decisionRequired}
            aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
          >
            {theme === 'dark' ? 'Clair' : 'Sombre'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleExport}
            disabled={decisionRequired}
            title={isEmpty ? 'Exporter la structure vide' : 'Exporter les données'}
          >
            Exporter JSON
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => fileInputRef.current?.click()}
            disabled={decisionRequired}
          >
            Importer JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            onChange={handleImport}
          />
        </div>
      </header>

      {awaitingDecision && (
        <div className="decision-banner" role="status">
          Décidez si le tirage est validé ou invalidé avant de continuer.
        </div>
      )}

      <main className="app-main">
        <Outlet />
      </main>

      <footer className="app-footer">
        <span>fata</span>
        <span className="muted">Dynamic Spin Wheel</span>
      </footer>

      {toast && (
        <div className={`app-toast feedback-${toast.tone}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  )
}
