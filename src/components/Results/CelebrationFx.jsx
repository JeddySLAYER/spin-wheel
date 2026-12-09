import { useEffect, useRef } from 'react'

const COLORS = ['#FFD700', '#E4572E', '#17BEBB', '#FFC914', '#2E86AB', '#A23B72', '#F18F01', '#76B041', '#ffffff', '#FF6B9D']

function randomBetween(min, max) {
  return min + Math.random() * (max - min)
}

function pickColor() {
  return COLORS[Math.floor(Math.random() * COLORS.length)]
}

function createConfetti(width, height, fromTop = true) {
  return {
    kind: 'confetti',
    x: Math.random() * width,
    y: fromTop ? randomBetween(-height * 0.35, height * 0.15) : randomBetween(0, height * 0.45),
    size: randomBetween(6, 13),
    color: pickColor(),
    vx: randomBetween(-1.8, 1.8),
    vy: randomBetween(1.6, 3.8),
    rotation: Math.random() * Math.PI * 2,
    spin: randomBetween(-0.24, 0.24),
    wobble: randomBetween(0.5, 1.8),
    life: randomBetween(3.2, 5.6),
    shape: Math.random() > 0.45 ? 'rect' : 'circle',
  }
}

function createFirework(width, height) {
  const x = randomBetween(width * 0.08, width * 0.92)
  const y = randomBetween(height * 0.08, height * 0.55)
  const primary = pickColor()
  const secondary = pickColor()
  const count = Math.floor(randomBetween(28, 42))
  const sparks = []

  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + randomBetween(-0.15, 0.15)
    const speed = randomBetween(2.2, 5.6)
    sparks.push({
      kind: 'spark',
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color: i % 2 === 0 ? primary : secondary,
      size: randomBetween(2, 4.2),
      life: randomBetween(0.9, 1.7),
      decay: randomBetween(0.01, 0.02),
    })
  }

  // ring flash center
  sparks.push({
    kind: 'flash',
    x,
    y,
    radius: 4,
    maxRadius: randomBetween(28, 48),
    color: primary,
    life: 1,
    decay: 0.045,
  })

  return sparks
}

export default function CelebrationFx() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) return undefined

    const context = canvas.getContext('2d')
    if (!context) return undefined

    let frameId = 0
    let particles = []
    let lastFirework = 0
    let running = true

    function resize() {
      const ratio = window.devicePixelRatio || 1
      const width = window.innerWidth
      const height = window.innerHeight
      canvas.width = Math.floor(width * ratio)
      canvas.height = Math.floor(height * ratio)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      return { width, height }
    }

    let { width, height } = resize()

    for (let i = 0; i < 120; i += 1) {
      particles.push(createConfetti(width, height, i % 3 !== 0))
    }
    particles.push(...createFirework(width, height))
    particles.push(...createFirework(width, height))
    particles.push(...createFirework(width, height))

    function onResize() {
      ;({ width, height } = resize())
    }

    function tick(timestamp) {
      if (!running) return

      context.clearRect(0, 0, width, height)

      if (timestamp - lastFirework > randomBetween(320, 620)) {
        particles.push(...createFirework(width, height))
        if (Math.random() > 0.45) {
          particles.push(...createFirework(width, height))
        }
        lastFirework = timestamp
      }

      const confettiCount = particles.filter((item) => item.kind === 'confetti').length
      if (confettiCount < 100) {
        for (let i = 0; i < 4; i += 1) {
          particles.push(createConfetti(width, height))
        }
      }

      const next = []

      particles.forEach((particle) => {
        if (particle.kind === 'confetti') {
          particle.x += particle.vx + Math.sin(particle.rotation) * particle.wobble * 0.4
          particle.y += particle.vy
          particle.rotation += particle.spin
          particle.life -= 0.016

          context.save()
          context.translate(particle.x, particle.y)
          context.rotate(particle.rotation)
          context.fillStyle = particle.color
          context.globalAlpha = Math.max(particle.life / 5.6, 0)
          if (particle.shape === 'circle') {
            context.beginPath()
            context.arc(0, 0, particle.size / 2.2, 0, Math.PI * 2)
            context.fill()
          } else {
            context.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2)
          }
          context.restore()

          if (particle.y < height + 24 && particle.life > 0) {
            next.push(particle)
          }
          return
        }

        if (particle.kind === 'flash') {
          particle.radius += (particle.maxRadius - particle.radius) * 0.18
          particle.life -= particle.decay
          context.beginPath()
          context.strokeStyle = particle.color
          context.globalAlpha = Math.max(particle.life * 0.55, 0)
          context.lineWidth = 2
          context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2)
          context.stroke()
          if (particle.life > 0) next.push(particle)
          return
        }

        particle.vx *= 0.982
        particle.vy = particle.vy * 0.982 + 0.04
        particle.x += particle.vx
        particle.y += particle.vy
        particle.life -= particle.decay

        context.beginPath()
        context.fillStyle = particle.color
        context.globalAlpha = Math.max(particle.life, 0)
        context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
        context.fill()

        context.beginPath()
        context.strokeStyle = particle.color
        context.globalAlpha = Math.max(particle.life * 0.5, 0)
        context.lineWidth = 1.4
        context.moveTo(particle.x, particle.y)
        context.lineTo(particle.x - particle.vx * 3, particle.y - particle.vy * 3)
        context.stroke()

        if (particle.life > 0) next.push(particle)
      })

      context.globalAlpha = 1
      particles = next
      frameId = window.requestAnimationFrame(tick)
    }

    window.addEventListener('resize', onResize)
    frameId = window.requestAnimationFrame(tick)

    return () => {
      running = false
      window.cancelAnimationFrame(frameId)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="celebration-fx"
      aria-hidden="true"
    />
  )
}
