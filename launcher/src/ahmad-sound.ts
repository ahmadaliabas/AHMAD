// AHMAD interface sound ("أحمد الفخم"): a soft low note under a rising three-note chime with a
// light reverb, played when the pointer reaches a control. Synthesized with Web Audio, so no
// sound files ship. Turn off with localStorage 'ahmad.sounds' = 'off'.

const HOVER_TARGETS = 'button:not(:disabled), a[href], [role="radio"], [role="tab"], [role="switch"], .setting-row, .home-preset, select'
let ctx: AudioContext | undefined
let out: GainNode | undefined
let reverb: ConvolverNode | undefined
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
    const compressor = ctx.createDynamicsCompressor()
    out = ctx.createGain()
    out.gain.value = 0.9
    out.connect(compressor).connect(ctx.destination)
    reverb = ctx.createConvolver()
    const length = Math.floor(ctx.sampleRate * 1.4)
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel)
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.2
    }
    reverb.buffer = impulse
    const wet = ctx.createGain()
    wet.gain.value = 0.35
    reverb.connect(wet).connect(compressor)
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
  return ctx
}

function note(freq: number, delay: number, length: number, volume: number, lowpass: number, send: number): void {
  const ac = ctx
  if (!ac || !out || !reverb) return
  const start = ac.currentTime + delay
  const osc = ac.createOscillator()
  const filter = ac.createBiquadFilter()
  const gain = ac.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  filter.type = 'lowpass'
  filter.frequency.value = lowpass
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  osc.connect(filter).connect(gain)
  gain.connect(out)
  if (send > 0) {
    const sendGain = ac.createGain()
    sendGain.gain.value = send
    gain.connect(sendGain).connect(reverb)
  }
  osc.start(start)
  osc.stop(start + length + 0.05)
}

function chime(): void {
  const ac = audio()
  if (!ac || ac.state !== 'running') return
  note(196, 0, 0.3, 0.1, 800, 0)
  ;[1046, 1568, 2093].forEach((freq, i) => note(freq, 0.04 + i * 0.04, 0.25, 0.05, 6000, 0.6))
}

export function installInterfaceSounds(): void {
  document.addEventListener('pointerover', event => {
    if (!enabled()) return
    const target = (event.target as Element | null)?.closest(HOVER_TARGETS) ?? null
    if (!target || target === lastTarget) return
    lastTarget = target
    const now = performance.now()
    if (now - lastAt < 90) return
    lastAt = now
    chime()
  }, { passive: true })
  document.addEventListener('pointerout', event => {
    const target = (event.target as Element | null)?.closest(HOVER_TARGETS) ?? null
    if (target === lastTarget && !target?.contains(event.relatedTarget as Node | null)) lastTarget = null
  }, { passive: true })
  // Browsers start audio only after a gesture: the first click unlocks it.
  document.addEventListener('pointerdown', () => {
    audio()
  }, { passive: true })
}
