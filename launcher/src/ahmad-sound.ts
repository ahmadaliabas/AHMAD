// AHMAD interface sounds: a soft synthesized tick on hover and a deeper tap on click.
// Generated with Web Audio, so no sound files ship. Turn off with localStorage 'ahmad.sounds' = 'off'.

const HOVER_TARGETS = 'button:not(:disabled), a[href], [role="radio"], [role="tab"], [role="switch"], .setting-row, .home-preset, select'
let ctx: AudioContext | undefined
let lastTarget: Element | null = null
let lastAt = 0

function enabled(): boolean {
  try {
    return localStorage.getItem('ahmad.sounds') !== 'off'
  } catch {
    return true
  }
}

function audio(): AudioContext | undefined {
  if (!ctx) {
    try {
      ctx = new AudioContext()
    } catch {
      return undefined
    }
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
  return ctx
}

function blip(from: number, to: number, length: number, volume: number): void {
  const ac = audio()
  if (!ac || ac.state !== 'running') return
  const now = ac.currentTime
  const osc = ac.createOscillator()
  const shimmer = ac.createOscillator()
  const gain = ac.createGain()
  const filter = ac.createBiquadFilter()
  osc.type = 'sine'
  shimmer.type = 'triangle'
  osc.frequency.setValueAtTime(from, now)
  osc.frequency.exponentialRampToValueAtTime(to, now + length)
  shimmer.frequency.setValueAtTime(from * 2, now)
  shimmer.frequency.exponentialRampToValueAtTime(to * 2, now + length)
  filter.type = 'lowpass'
  filter.frequency.value = 5200
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
  const shimmerGain = ac.createGain()
  shimmerGain.gain.value = 0.18
  osc.connect(gain)
  shimmer.connect(shimmerGain).connect(gain)
  gain.connect(filter).connect(ac.destination)
  osc.start(now)
  shimmer.start(now)
  osc.stop(now + length + 0.02)
  shimmer.stop(now + length + 0.02)
}

export function installInterfaceSounds(): void {
  document.addEventListener('pointerover', event => {
    if (!enabled()) return
    const target = (event.target as Element | null)?.closest(HOVER_TARGETS) ?? null
    if (!target || target === lastTarget) return
    lastTarget = target
    const now = performance.now()
    if (now - lastAt < 55) return
    lastAt = now
    blip(1760, 1320, 0.045, 0.035)
  }, { passive: true })
  document.addEventListener('pointerout', event => {
    const target = (event.target as Element | null)?.closest(HOVER_TARGETS) ?? null
    if (target === lastTarget && !target?.contains(event.relatedTarget as Node | null)) lastTarget = null
  }, { passive: true })
  // Browsers start audio only after a gesture: the first click unlocks it.
  document.addEventListener('pointerdown', event => {
    audio()
    if (!enabled()) return
    if ((event.target as Element | null)?.closest(HOVER_TARGETS)) blip(880, 520, 0.07, 0.06)
  }, { passive: true })
}
