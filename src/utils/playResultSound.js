let sharedContext = null

function getAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return null
  if (!sharedContext || sharedContext.state === 'closed') {
    sharedContext = new AudioCtx()
  }
  return sharedContext
}

function tone(context, { frequency, start, duration, gain = 0.08, type = 'triangle' }) {
  const oscillator = context.createOscillator()
  const envelope = context.createGain()

  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)

  envelope.gain.setValueAtTime(0.0001, start)
  envelope.gain.exponentialRampToValueAtTime(gain, start + 0.02)
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)

  oscillator.connect(envelope)
  envelope.connect(context.destination)

  oscillator.start(start)
  oscillator.stop(start + duration + 0.05)
}

/**
 * Petit jingle festif au moment du résultat (Web Audio, sans fichier).
 */
export async function playResultSound() {
  try {
    const context = getAudioContext()
    if (!context) return

    if (context.state === 'suspended') {
      await context.resume()
    }

    const now = context.currentTime
    const notes = [
      { frequency: 523.25, start: now, duration: 0.18, gain: 0.07 },
      { frequency: 659.25, start: now + 0.12, duration: 0.18, gain: 0.075 },
      { frequency: 783.99, start: now + 0.24, duration: 0.22, gain: 0.08 },
      { frequency: 1046.5, start: now + 0.4, duration: 0.45, gain: 0.09 },
    ]

    notes.forEach((note) => tone(context, { ...note, type: 'triangle' }))

    // Légère harmonique pour un côté « fanfare ».
    tone(context, {
      frequency: 1318.5,
      start: now + 0.42,
      duration: 0.35,
      gain: 0.035,
      type: 'sine',
    })
  } catch {
    // Silencieux si le navigateur bloque l’audio.
  }
}
