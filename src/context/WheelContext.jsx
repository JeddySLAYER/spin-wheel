import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { exportData as exportDataService } from '../services/exportService.js'
import {
  clearData,
  importDataFromFile,
  loadData,
  saveData,
} from '../services/storageService.js'
import {
  deleteSavedConfiguration as deleteSavedConfigurationService,
  restoreConfiguration as restoreConfigurationService,
  saveCurrentConfiguration as saveCurrentConfigurationService,
} from '../services/configurationService.js'
import {
  addElement as addElementService,
  invalidateDraw as invalidateDrawService,
  performDraw as performDrawService,
  removeElement as removeElementService,
  resetConfiguration as resetConfigurationService,
  updateElement as updateElementService,
  validateDraw as validateDrawService,
} from '../services/wheelService.js'
import { createEmptyData } from '../utils/defaults.js'
import { validateConfiguration } from '../utils/validateConfiguration.js'

const WheelContext = createContext(null)

function splitLoadedState(loaded) {
  const pendingDraw = loaded.pendingDraw || null
  const { pendingDraw: _ignored, ...data } = loaded
  return {
    data: { ...data, pendingDraw: null },
    pendingDraw,
    // Après rechargement, toute décision en cours doit être tranchée tout de suite.
    awaitingDecision: Boolean(pendingDraw),
  }
}

export function WheelProvider({ children }) {
  const [initial] = useState(() => splitLoadedState(loadData()))
  const [data, setData] = useState(initial.data)
  const [hydrated, setHydrated] = useState(false)
  const [pendingDraw, setPendingDraw] = useState(initial.pendingDraw)
  const [awaitingDecision, setAwaitingDecision] = useState(initial.awaitingDecision)

  useEffect(() => {
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    saveData({ ...data, pendingDraw })
  }, [data, pendingDraw, hydrated])

  const decisionRequired = Boolean(pendingDraw) || awaitingDecision

  const replaceData = useCallback((nextData) => {
    setData({ ...nextData, pendingDraw: null })
    setPendingDraw(null)
    setAwaitingDecision(false)
  }, [])

  const resetData = useCallback(() => {
    if (pendingDraw || awaitingDecision) {
      return { ok: false, errors: ['Terminez d’abord le tirage en cours.'] }
    }
    const empty = clearData()
    setData(empty)
    setPendingDraw(null)
    setAwaitingDecision(false)
    return empty
  }, [pendingDraw, awaitingDecision])

  const exportData = useCallback(async (format = 'json') => {
    return exportDataService(data, format)
  }, [data])

  const importJson = useCallback(async (file) => {
    if (pendingDraw || awaitingDecision) {
      throw new Error('Terminez d’abord le tirage en cours (valider ou invalider).')
    }
    const imported = await importDataFromFile(file)
    setData({ ...imported, pendingDraw: null })
    setPendingDraw(null)
    setAwaitingDecision(false)
    return imported
  }, [data, pendingDraw, awaitingDecision])

  const addElement = useCallback((draft, options) => {
    if (pendingDraw || awaitingDecision) {
      return { ok: false, errors: ['Terminez d’abord le tirage en cours.'], data }
    }
    const result = addElementService(data, draft, options)
    if (result.ok) setData(result.data)
    return result
  }, [data, pendingDraw, awaitingDecision])

  const updateElement = useCallback((elementId, patch, options) => {
    if (pendingDraw || awaitingDecision) {
      return { ok: false, errors: ['Terminez d’abord le tirage en cours.'], data }
    }
    const result = updateElementService(data, elementId, patch, options)
    if (result.ok) setData(result.data)
    return result
  }, [data, pendingDraw, awaitingDecision])

  const removeElement = useCallback((elementId, options) => {
    if (pendingDraw || awaitingDecision) {
      return { ok: false, errors: ['Terminez d’abord le tirage en cours.'], data }
    }
    const result = removeElementService(data, elementId, options)
    if (result.ok) setData(result.data)
    return result
  }, [data, pendingDraw, awaitingDecision])

  const performDraw = useCallback((options) => {
    if (pendingDraw || awaitingDecision) {
      return { ok: false, errors: ['Un tirage attend déjà une décision.'], draw: null }
    }
    const result = performDrawService(data, options)
    if (result.ok) {
      setPendingDraw(result.draw)
      setAwaitingDecision(false)
    }
    return result
  }, [data, pendingDraw, awaitingDecision])

  const markSpinFinished = useCallback(() => {
    setAwaitingDecision(true)
  }, [])

  const validateDraw = useCallback(() => {
    if (!pendingDraw) {
      return { ok: false, errors: ['Aucun tirage à valider.'] }
    }
    const result = validateDrawService(data, pendingDraw)
    if (result.ok) {
      setData(result.data)
      setPendingDraw(null)
      setAwaitingDecision(false)
    }
    return result
  }, [data, pendingDraw])

  const invalidateDraw = useCallback(() => {
    if (!pendingDraw) {
      return { ok: false, errors: ['Aucun tirage à invalider.'] }
    }
    const result = invalidateDrawService(data, pendingDraw)
    if (result.ok) {
      setData(result.data)
      setPendingDraw(null)
      setAwaitingDecision(false)
    }
    return result
  }, [data, pendingDraw])

  const resetConfiguration = useCallback(() => {
    if (pendingDraw || awaitingDecision) {
      return { ok: false, errors: ['Terminez d’abord le tirage en cours.'], data }
    }
    const result = resetConfigurationService(data)
    if (result.ok) setData(result.data)
    return result
  }, [data, pendingDraw, awaitingDecision])

  const saveConfiguration = useCallback((name, options) => {
    if (pendingDraw || awaitingDecision) {
      return { ok: false, errors: ['Terminez d’abord le tirage en cours.'], data }
    }
    const result = saveCurrentConfigurationService(data, name, options)
    if (result.ok) setData(result.data)
    return result
  }, [data, pendingDraw, awaitingDecision])

  const restoreConfiguration = useCallback((configurationId, mode) => {
    if (pendingDraw || awaitingDecision) {
      return { ok: false, errors: ['Terminez d’abord le tirage en cours.'], data }
    }
    const result = restoreConfigurationService(data, configurationId, mode)
    if (result.ok) setData(result.data)
    return result
  }, [data, pendingDraw, awaitingDecision])

  const deleteSavedConfiguration = useCallback((configurationId) => {
    if (pendingDraw || awaitingDecision) {
      return { ok: false, errors: ['Terminez d’abord le tirage en cours.'], data }
    }
    const result = deleteSavedConfigurationService(data, configurationId)
    if (result.ok) setData(result.data)
    return result
  }, [data, pendingDraw, awaitingDecision])

  const validation = useMemo(
    () => validateConfiguration(data.elements),
    [data.elements],
  )

  const value = useMemo(
    () => ({
      data,
      elements: data.elements,
      drawHistory: data.drawHistory,
      changeLog: data.changeLog,
      savedConfigurations: data.savedConfigurations || [],
      config: data.config,
      pendingDraw,
      decisionRequired,
      awaitingDecision,
      setData,
      replaceData,
      resetData,
      resetConfiguration,
      saveConfiguration,
      restoreConfiguration,
      deleteSavedConfiguration,
      exportData,
      importJson,
      addElement,
      updateElement,
      removeElement,
      performDraw,
      markSpinFinished,
      validateDraw,
      invalidateDraw,
      validation,
      isConfigured: data.elements.length > 0 && validation.valid,
      isEmpty: data.elements.length === 0,
    }),
    [
      data,
      pendingDraw,
      decisionRequired,
      awaitingDecision,
      replaceData,
      resetData,
      resetConfiguration,
      saveConfiguration,
      restoreConfiguration,
      deleteSavedConfiguration,
      exportData,
      importJson,
      addElement,
      updateElement,
      removeElement,
      performDraw,
      markSpinFinished,
      validateDraw,
      invalidateDraw,
      validation,
    ],
  )

  return <WheelContext.Provider value={value}>{children}</WheelContext.Provider>
}

export function useWheelStore() {
  const context = useContext(WheelContext)
  if (!context) {
    throw new Error('useWheelStore doit être utilisé dans un WheelProvider.')
  }
  return context
}

export function getInitialEmptyData() {
  return createEmptyData()
}
