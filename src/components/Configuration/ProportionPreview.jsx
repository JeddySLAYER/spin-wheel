export default function ProportionPreview({ items }) {
  const active = items.filter((item) => item.active && item.proportion > 0)

  if (active.length === 0) {
    return (
      <div className="panel">
        <h2>Aperçu des proportions</h2>
        <p className="muted">Aucune portion active pour le moment.</p>
      </div>
    )
  }

  return (
    <div className="panel">
      <h2>Aperçu des proportions</h2>
      <p className="muted">Recalculées automatiquement selon les quantités et règles.</p>

      <div className="proportion-bar" role="img" aria-label="Répartition des segments">
        {active.map((item) => (
          <div
            key={item.id}
            className="proportion-segment"
            style={{
              width: `${item.proportion}%`,
              background: item.color,
            }}
            title={`${item.name} — ${item.proportion.toFixed(2)} %`}
          />
        ))}
      </div>

      <ul className="proportion-legend">
        {items.map((item) => (
          <li key={item.id}>
            <span className="swatch" style={{ background: item.color }} />
            <span className="legend-name">{item.name}</span>
            <strong>{Number(item.proportion || 0).toFixed(2)} %</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}
