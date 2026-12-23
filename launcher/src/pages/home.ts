import heroUrl from '../assets/ahmad-hero.jpg'
import { activeConsoleProfile, graphicsPresets, matchesPreset } from '../graphics-presets'
import { isNvidiaGpu, settingValue, tx } from '../render'
import { state } from '../state'
import { esc } from '../ui'
import type { Page } from '../views'

// "Loading screen" home: the player's photo in a crimson duotone crossed by Vice City sunset
// stripes, the name set huge in Kufi, a slanted play plate, quality as one dial, and a gauge strip.

const presetNames: Record<string, string> = {
  'max-fps': 'Fast',
  performance: 'Smooth',
  balanced: 'High',
  quality: 'Maximum',
}

function summary(): string {
  const parts: string[] = []
  const mode = settingValue('upscaler_mode')
  parts.push(mode === 'native' || mode === 'dlaa' ? tx('Native 4K') : tx('4K with DLSS'))
  if (activeConsoleProfile() === 'ps5-pro') parts.push(tx('PS5 Pro quality'))
  if (settingValue('neural_rendering') === 'on') parts.push('DLSS 5')
  return tx('Ready on {0}.', parts.join(tx(', ')))
}

function qualityDial(): string {
  const presets = graphicsPresets()
  const current = presets.find(matchesPreset)
  const pending = state.hardwarePending || !state.settingsLoaded
  const index = current ? presets.indexOf(current) : -1
  const fill = index < 0 ? 0 : (index / Math.max(1, presets.length - 1)) * 100
  return `<div class="dial" role="radiogroup" aria-label="${tx('Quality')}" style="--dial:${fill}%">
    <span class="dial-track" aria-hidden="true"><span class="dial-fill"></span></span>
    ${presets.map(item => `<button type="button" class="dial-stop" role="radio" aria-checked="${item === current}"
      data-action="graphics-preset" data-profile="${item.id}"${pending ? ' disabled' : ''}>
      <span class="dial-knob" aria-hidden="true"></span><span class="dial-label">${tx(presetNames[item.id] ?? item.label)}</span>
    </button>`).join('')}
  </div>`
}

function vramGauge(): string {
  const bytes = state.hardware?.vramBytes ?? 0
  const total = bytes > 0 ? bytes / 2 ** 30 : 0
  return `<div class="gauge">
    <span class="gauge-label">${tx('Video memory')}</span>
    <span class="gauge-value" dir="ltr">${total ? `${Math.round(total)}<small> GB</small>` : '—'}</span>
  </div>`
}

function consoleGauge(): string {
  const current = activeConsoleProfile()
  const items: [string, string][] = [['series-s', 'Series S'], ['series-x', 'Series X'], ['ps5-pro', 'PS5 Pro']]
  return `<div class="gauge">
    <span class="gauge-label">${tx('Device profile')}</span>
    <span class="gauge-seg" role="radiogroup" aria-label="${tx('Device profile')}">
      ${items.map(([id, label]) => `<button type="button" role="radio" aria-checked="${current === id}"
        data-seg-kind="launch" data-seg-key="console" data-seg-value="${id}">${label}</button>`).join('')}
    </span>
  </div>`
}

function neuralGauge(): string {
  const on = settingValue('neural_rendering') === 'on'
  return `<div class="gauge">
    <span class="gauge-label">DLSS 5</span>
    <button type="button" class="gauge-switch" role="switch" aria-checked="${on}" aria-label="DLSS 5"${isNvidiaGpu() ? '' : ' disabled'}
      data-seg-kind="setting" data-seg-key="neural_rendering" data-seg-value="${on ? 'off' : 'on'}">
      <span class="gauge-switch-text">${on ? tx('On') : tx('Off')}</span><span class="gauge-switch-dot" aria-hidden="true"></span>
    </button>
  </div>`
}

function updateGauge(): string {
  const info = state.updateInfo
  const version = (state.boot?.appVersion ?? '').replace(/\.0$/, '')
  return `<div class="gauge">
    <span class="gauge-label">${tx('Updates')}</span>
    ${info?.updateAvailable
      ? `<button type="button" class="gauge-update" popovertarget="update-menu">${tx('Update to {0}', info.latestVersion.replace(/\.0$/, ''))}</button>`
      : `<span class="gauge-value small">${tx('Up to date')} <span dir="ltr">${esc(version)}</span></span>`}
  </div>`
}

export const homePage: Page = {
  render() {
    return `<div class="poster">
      <section class="poster-photo" aria-hidden="true">
        <img src="${heroUrl}" alt="">
        <span class="poster-tint"></span>
        <span class="poster-sun"></span>
        <span class="poster-stripes"><i></i><i></i><i></i><i></i></span>
        <span class="poster-fade"></span>
        <span class="poster-caption"><b dir="ltr">AHMAD</b><small>${tx('GTA VI launcher for PC, in Arabic')}</small></span>
      </section>
      <section class="poster-copy">
        <h1 class="poster-name">أحمد</h1>
        <p class="poster-summary">${esc(summary())}</p>
        <div class="poster-actions">
          <button type="button" class="poster-link" data-tab="Saves">${tx('Saves')}</button>
          <button type="button" class="poster-link" data-tab="Mods">${tx('Mods')}</button>
        </div>
        <div class="poster-quality">
          <div class="poster-head"><h2>${tx('Quality')}</h2><button type="button" class="poster-link" data-tab="Settings">${tx('All settings')}</button></div>
          ${qualityDial()}
        </div>
        <div class="gauges">${vramGauge()}${consoleGauge()}${neuralGauge()}${updateGauge()}</div>
      </section>
    </div>`
  },
}
