import { describeArc, polarToCartesian } from '../../utils/calculateAngles.js'

function contrastText(hex) {
  const raw = String(hex || '#888888').replace('#', '')
  if (raw.length !== 6) return '#fff'
  const r = parseInt(raw.slice(0, 2), 16)
  const g = parseInt(raw.slice(2, 4), 16)
  const b = parseInt(raw.slice(4, 6), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.62 ? '#111' : '#fff'
}

export default function WheelSegment({ segment, cx, cy, radius }) {
  if (!segment.active || segment.sweepAngle <= 0) {
    return null
  }

  const path = describeArc(cx, cy, radius, segment.startAngle, segment.endAngle)
  const labelRadius = radius * 0.62
  const labelPos = polarToCartesian(cx, cy, labelRadius, segment.midAngle)
  const showLabel = segment.sweepAngle >= 18
  const shortName =
    segment.name.length > 14 ? `${segment.name.slice(0, 13)}…` : segment.name

  return (
    <g className="wheel-segment">
      <path d={path} fill={segment.color} stroke="rgba(0,0,0,0.35)" strokeWidth="1.5" />
      {showLabel && (
        <text
          x={labelPos.x}
          y={labelPos.y}
          fill={contrastText(segment.color)}
          fontSize="13"
          fontWeight="700"
          textAnchor="middle"
          dominantBaseline="middle"
        >
          {shortName}
        </text>
      )}
    </g>
  )
}
