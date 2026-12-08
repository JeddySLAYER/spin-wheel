export default function ChangeLogItem({ entry }) {
  const hasDiff =
    entry.oldValue !== undefined &&
    entry.oldValue !== null &&
    entry.newValue !== undefined &&
    entry.newValue !== null &&
    typeof entry.oldValue !== 'object' &&
    typeof entry.newValue !== 'object'

  return (
    <article className="changelog-card">
      <div className="changelog-card-top">
        <strong>{entry.description || entry.type}</strong>
        <span className="muted">
          {entry.date} {entry.time}
        </span>
      </div>

      {entry.elementName && (
        <p className="changelog-element">
          Élément : <strong>{entry.elementName}</strong>
        </p>
      )}

      {hasDiff && (
        <p className="muted">
          {String(entry.oldValue)} → {String(entry.newValue)}
        </p>
      )}
    </article>
  )
}
