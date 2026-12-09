import { NavLink, Outlet } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../../context/ThemeContext.jsx'
import { useWheelStore } from '../../context/WheelContext.jsx'
import { EXPORT_FORMATS } from '../../services/exportService.js'

export default function AppLayout() {
  const { exportData, importJson, decisionRequired, awaitingDecision, isEmpty } = useWheelStore()
  const { theme, toggleTheme, logoSrc } = useTheme()
  const fileInputRef = useRef(null)
  const exportMenuRef = useRef(null)
  const [toast, setToast] = useState(null)
  const [exportOpen, setExportOpen] = useState(false)

  function showToast(tone, message) {
    setToast({ tone, message })
    window.setTimeout(() => setToast(null), 3200)
  }

  useEffect(() => {
    if (!exportOpen) return undefined

    function handlePointerDown(event) {
      if (!exportMenuRef.current?.contains(event.target)) {
        setExportOpen(false)
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') setExportOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [exportOpen])

  async function handleExport(format) {
    setExportOpen(false)
    try {
      const filename = await exportData(format)
      showToast('success', `Export réussi : ${filename || format.toUpperCase()}`)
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
          <NavLink
            to="/manuel"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            onClick={(event) => {
              if (decisionRequired) event.preventDefault()
            }}
            aria-disabled={decisionRequired}
          >
            Manuel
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

          <div className="export-menu" ref={exportMenuRef}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setExportOpen((open) => !open)}
              disabled={decisionRequired}
              aria-expanded={exportOpen}
              aria-haspopup="menu"
              title={isEmpty ? 'Exporter la structure vide' : 'Exporter les données'}
            >
              Exporter
            </button>
            {exportOpen && (
              <div className="export-dropdown" role="menu" aria-label="Formats d’export">
                {EXPORT_FORMATS.map((format) => (
                  <button
                    key={format.id}
                    type="button"
                    className="export-dropdown-item"
                    role="menuitem"
                    onClick={() => handleExport(format.id)}
                  >
                    {format.label}
                    <span className="muted">.{format.extension}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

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
