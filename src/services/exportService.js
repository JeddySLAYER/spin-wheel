import { CHANGE_SOURCES, DATA_VERSION } from '../utils/defaults.js'
import { buildExportFilename, exportDataToFile } from './storageService.js'

export const EXPORT_FORMATS = [
  { id: 'json', label: 'JSON', extension: 'json' },
  { id: 'csv', label: 'CSV', extension: 'csv' },
  { id: 'xlsx', label: 'Excel', extension: 'xlsx' },
  { id: 'pdf', label: 'PDF', extension: 'pdf' },
]

function stampFilename(extension) {
  return buildExportFilename('fata-wheel').replace(/\.json$/, `.${extension}`)
}

function downloadBlob(blob, filename) {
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

function escapeCsv(value) {
  const text = value === null || value === undefined ? '' : String(value)
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

function rowsToCsv(headers, rows) {
  const lines = [headers.map(escapeCsv).join(',')]
  rows.forEach((row) => {
    lines.push(headers.map((header) => escapeCsv(row[header])).join(','))
  })
  return `${lines.join('\n')}\n`
}

function getDrawRows(data) {
  return (data.drawHistory || []).map((entry) => ({
    Numéro: entry.number ?? '',
    Prix: entry.prizeName || entry.elementName || '',
    Statut: entry.status || '',
    Proportion: entry.proportion ?? '',
    Date: entry.date || '',
    Heure: entry.time || '',
  }))
}

function getElementRows(data) {
  return (data.elements || []).map((element) => ({
    Nom: element.name || '',
    'Quantité initiale': element.initialQuantity ?? '',
    'Quantité restante': element.remainingQuantity ?? '',
    Mode: element.distributionMode || '',
    Comportement: element.behavior || '',
    'Proportion fixe': element.fixedProportion ?? '',
    Couleur: element.color || '',
    Actif: element.active ? 'oui' : 'non',
  }))
}

function getConfigRows(data) {
  return (data.savedConfigurations || []).map((item) => ({
    Nom: item.name || '',
    Note: item.note || '',
    Date: item.date || '',
    Heure: item.time || '',
    Éléments: item.elementCount ?? item.elements?.length ?? 0,
    'Quantités restantes': item.totalRemaining ?? '',
  }))
}

function getLiveChangeRows(data) {
  return (data.changeLog || [])
    .filter((entry) => entry.source === CHANGE_SOURCES.LIVE)
    .map((entry) => ({
      Type: entry.type || '',
      Élément: entry.elementName || '',
      Description: entry.description || '',
      'Ancienne valeur':
        entry.oldValue !== null && typeof entry.oldValue !== 'object'
          ? entry.oldValue
          : '',
      'Nouvelle valeur':
        entry.newValue !== null && typeof entry.newValue !== 'object'
          ? entry.newValue
          : '',
      Date: entry.date || '',
      Heure: entry.time || '',
    }))
}

function exportCsv(data) {
  const sections = [
    ['=== Éléments ===', getElementRows(data)],
    ['=== Tirages ===', getDrawRows(data)],
    ['=== Roues configurées ===', getConfigRows(data)],
    ['=== Modifications en plein tirage ===', getLiveChangeRows(data)],
  ]

  const chunks = []
  sections.forEach(([title, rows], index) => {
    if (index > 0) chunks.push('')
    chunks.push(title)
    if (rows.length === 0) {
      chunks.push('(aucune donnée)')
      return
    }
    const headers = Object.keys(rows[0])
    chunks.push(rowsToCsv(headers, rows).trimEnd())
  })

  const filename = stampFilename('csv')
  // BOM UTF-8 pour que Excel Windows lise correctement les accents.
  const blob = new Blob([`\uFEFF${chunks.join('\n')}\n`], {
    type: 'text/csv;charset=utf-8',
  })
  return downloadBlob(blob, filename)
}

async function exportExcel(data) {
  const XLSX = await import('xlsx')
  const workbook = XLSX.utils.book_new()
  const sheets = [
    ['Éléments', getElementRows(data)],
    ['Tirages', getDrawRows(data)],
    ['Configurations', getConfigRows(data)],
    ['Modifications live', getLiveChangeRows(data)],
  ]

  sheets.forEach(([name, rows]) => {
    const sheet = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Info: 'Aucune donnée' }])
    XLSX.utils.book_append_sheet(workbook, sheet, name)
  })

  const filename = stampFilename('xlsx')
  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  return downloadBlob(blob, filename)
}

async function exportPdf(data) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])
  const autoTable = autoTableModule.default
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const exportedAt = new Date().toLocaleString('fr-FR')

  doc.setFontSize(16)
  doc.text('fata — Dynamic Spin Wheel', 14, 18)
  doc.setFontSize(10)
  doc.text(`Export du ${exportedAt}`, 14, 25)
  doc.text(`Version données : ${DATA_VERSION}`, 14, 30)

  const tables = [
    { title: 'Éléments', rows: getElementRows(data) },
    { title: 'Tirages', rows: getDrawRows(data) },
    { title: 'Roues configurées', rows: getConfigRows(data) },
    { title: 'Modifications en plein tirage', rows: getLiveChangeRows(data) },
  ]

  let startY = 36
  tables.forEach((table) => {
    if (startY > 250) {
      doc.addPage()
      startY = 20
    }

    doc.setFontSize(12)
    doc.text(table.title, 14, startY)
    startY += 4

    const headers = table.rows.length ? Object.keys(table.rows[0]) : ['Info']
    const body = table.rows.length
      ? table.rows.map((row) => headers.map((header) => String(row[header] ?? '')))
      : [['Aucune donnée']]

    autoTable(doc, {
      startY: startY + 2,
      head: [headers],
      body,
      styles: { fontSize: 8, cellPadding: 1.5 },
      headStyles: { fillColor: [230, 184, 0], textColor: [24, 24, 27] },
      margin: { left: 14, right: 14 },
    })

    startY = (doc.lastAutoTable?.finalY || startY) + 12
  })

  const filename = stampFilename('pdf')
  doc.save(filename)
  return filename
}

/**
 * Exporte les données dans le format demandé.
 * @param {object} data
 * @param {'json'|'csv'|'xlsx'|'pdf'} format
 */
export async function exportData(data, format = 'json') {
  switch (format) {
    case 'csv':
      return exportCsv(data)
    case 'xlsx':
      return exportExcel(data)
    case 'pdf':
      return exportPdf(data)
    case 'json':
    default:
      return exportDataToFile(data, stampFilename('json'))
  }
}
