import WheelPointer from './WheelPointer.jsx'
import WheelSegment from './WheelSegment.jsx'

const SIZE = 420
const CX = SIZE / 2
const CY = SIZE / 2
const RADIUS = 190

export default function Wheel({
  angles = [],
  rotation = 0,
  spinning = false,
  onSpinEnd,
}) {
  const visible = angles.filter((item) => item.active && item.sweepAngle > 0)

  return (
    <div className="wheel-stage">
      <WheelPointer />
      <div className="wheel-disk-wrap">
        <svg
          className={`wheel-disk ${spinning ? 'is-spinning' : ''}`}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width="100%"
          style={{ transform: `rotate(${rotation}deg)` }}
          onTransitionEnd={(event) => {
            if (event.propertyName !== 'transform') return
            if (event.target !== event.currentTarget) return
            onSpinEnd?.()
          }}
          role="img"
          aria-label="Roue de tirage fata"
        >
          <circle cx={CX} cy={CY} r={RADIUS + 6} fill="var(--bg-elevated)" stroke="var(--border)" strokeWidth="4" />
          {visible.map((segment) => (
            <WheelSegment
              key={segment.id}
              segment={segment}
              cx={CX}
              cy={CY}
              radius={RADIUS}
            />
          ))}
          <circle cx={CX} cy={CY} r="28" fill="var(--bg-panel)" stroke="var(--accent)" strokeWidth="3" />
          <text
            x={CX}
            y={CY}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="var(--text)"
            fontSize="12"
            fontWeight="700"
          >
            fata
          </text>
        </svg>
      </div>
    </div>
  )
}
