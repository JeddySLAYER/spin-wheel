import { DRAW_STATUS, STORAGE_KEY, createEmptyData, DATA_VERSION } from '../utils/defaults.js'

function isValidPayload(data) {
  return (
    data &&
    typeof data === 'object' &&
    Array.isArray(data.elements) &&
    Array.isArray(data.drawHistory) &&
    Array.isArray(data.changeLog)
  )
}

function normalizeDrawHistory(drawHistory = []) {
  return (drawHistory || [])
    .filter((entry) => entry && entry.status !== DRAW_STATUS.PENDING)
    .map((entry) => ({
      ...entry,
      prizeName: entry.prizeName || entry.elementName || '—',
      elementName: entry.elementName || entry.prizeName || '—',
    }))
}

function normalizeSavedConfigurations(savedConfigurations = []) {
  return (savedConfigurations || [])
    .filter((item) => item && Array.isArray(item.elements) && item.name)
    .map((item) => ({
      ...item,
      elementCount: item.elementCount ?? item.elements.length,
      totalRemaining:
        item.totalRemaining ??
        item.elements.reduce(
          (sum, element) => sum + (Number(element.remainingQuantity) || 0),
          0,
        ),
    }))
}

function normalizePendingDraw(pendingDraw) {
  if (!pendingDraw || typeof pendingDraw !== 'object') return null
  if (!pendingDraw.id || !pendingDraw.elementId) return null

  return {
    ...pendingDraw,
    prizeName: pendingDraw.prizeName || pendingDraw.elementName || '—',
    elementName: pendingDraw.elementName || pendingDraw.prizeName || '—',
    status: DRAW_STATUS.PENDING,
    proportion: Number(pendingDraw.proportion) || 0,
  }
}

function coreFields(parsed = {}) {
  const empty = createEmptyData()
  return {
    version: DATA_VERSION,
    config: {
      ...empty.config,
      ...(parsed.config || {}),
    },
    elements: Array.isArray(parsed.elements) ? parsed.elements : [],
    drawHistory: normalizeDrawHistory(parsed.drawHistory),
    changeLog: Array.isArray(parsed.changeLog) ? parsed.changeLog : [],
    savedConfigurations: normalizeSavedConfigurations(parsed.savedConfigurations),
  }
}

function normalizePayload(parsed, { keepPending = true } = {}) {
  return {
    ...coreFields(parsed),
    pendingDraw: keepPending ? normalizePendingDraw(parsed.pendingDraw) : null,
  }
}

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return createEmptyData()
    }

    const parsed = JSON.parse(raw)
    if (!isValidPayload(parsed)) {
      return createEmptyData()
    }

    return normalizePayload(parsed, { keepPending: true })
  } catch {
    return createEmptyData()
  }
}

export function saveData(data) {
  const payload = {
    ...coreFields(data),
    pendingDraw: normalizePendingDraw(data.pendingDraw),
    version: DATA_VERSION,
    config: {
      ...coreFields(data).config,
      updatedAt: new Date().toISOString(),
      createdAt: data.config?.createdAt || new Date().toISOString(),
    },
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  return payload
}

export function clearData() {
  localStorage.removeItem(STORAGE_KEY)
  return createEmptyData()
}

export function buildExportFilename(prefix = 'fata-wheel') {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
  return `${prefix}-${stamp}.json`
}

export function exportDataToFile(data, filename = buildExportFilename()) {
  // L’export JSON est une sauvegarde propre : pas de tirage en cours.
  const payload = {
    ...coreFields(data),
    version: DATA_VERSION,
    exportedAt: new Date().toISOString(),
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  return filename
}

export function importDataFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!isValidPayload(parsed)) {
          reject(new Error('Fichier JSON invalide : structure attendue non respectée.'))
          return
        }

        // Un import remplace l’état : aucun tirage en cours conservé.
        resolve(normalizePayload({ ...parsed, version: DATA_VERSION }, { keepPending: false }))
      } catch {
        reject(new Error('Impossible de lire le fichier JSON.'))
      }
    }

    reader.onerror = () => reject(new Error('Erreur lors de la lecture du fichier.'))
    reader.readAsText(file)
  })
}
