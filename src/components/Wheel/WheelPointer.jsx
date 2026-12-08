export default function WheelPointer() {
  return (
    <div className="wheel-pointer" aria-hidden>
      <svg viewBox="0 0 40 48" width="40" height="48">
        <polygon points="20,48 4,8 36,8" fill="var(--accent)" stroke="#111" strokeWidth="2" />
        <circle cx="20" cy="10" r="5" fill="#111" />
      </svg>
    </div>
  )
}
