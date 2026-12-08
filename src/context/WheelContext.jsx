import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  clearData,
  exportDataToFile,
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

export function WheelProvider({ children }) {
  const [data, setData] = useState(() => loadData())
  const [hydrated, setHydrated] = useState(false)
  const [pendingDraw, setPendingDraw] = useState(null)
  const [awaitingDecision, setAwaitingDecision] = useState(false)

  useEffect(() => {
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    saveData(data)
  }, [data, hydrated])

  const decisionRequired = Boolean(pendingDraw) || awaitingDecision

  const replaceData = useCallback((nextData) => {
    setData(nextData)
  }, [])

  const resetData = useCallback(() => {
    if (pendingDraw || awaitingDecision) {
      return { ok: false, errors: ['Terminez d’abord le tirage en cours.'] }
    }
    const empty = clearData()
    setData(empty)
    return empty
  }, [pendingDraw, awaitingDecision])

  const exportJson = useCallback(() => {
    return exportDataToFile(data)
  }, [data])

  const importJson = useCallback(async (file) => {
    if (pendingDraw || awaitingDecision) {
      throw new Error('Terminez d’abord le tirage en cours (valider ou invalider).')
    }
    const imported = await importDataFromFile(file)
    setData(imported)
    return imported
  }, [data, pendingDraw, awaitingDecision])

  const addElement = useCallback((draft) => {
    if (pendingDraw || awaitingDecision) {
      return { ok: false, errors: ['Terminez d’abord le tirage en cours.'], data }
    }
    const result = addElementService(data, draft)
    if (result.ok) setData(result.data)
    return result
  }, [data, pendingDraw, awaitingDecision])

  const updateElement = useCallback((elementId, patch) => {
    if (pendingDraw || awaitingDecision) {
      return { ok: false, errors: ['Terminez d’abord le tirage en cours.'], data }
    }
    const result = updateElementService(data, elementId, patch)
    if (result.ok) setData(result.data)
    return result
  }, [data, pendingDraw, awaitingDecision])

  const removeElement = useCallback((elementId) => {
    if (pendingDraw || awaitingDecision) {
      return { ok: false, errors: ['Terminez d’abord le tirage en cours.'], data }
    }
    const result = removeElementService(data, elementId)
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
      exportJson,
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
      exportJson,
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
