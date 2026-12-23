import heroUrl from '../assets/ahmad-hero.jpg'
import { activeConsoleProfile, graphicsPresets, matchesPreset } from '../graphics-presets'
import { compactGpuName, isNvidiaGpu, settingValue, tx } from '../render'
import { state } from '../state'
import { esc } from '../ui'
import type { Page } from '../views'

const presetNotes: Record<string, string> = {
  'max-fps': 'Highest frame rate',
  performance: 'Smooth and sharp',
  balanced: 'DLSS Quality · 4K',
  quality: 'Maximum detail · 4K',
}

function chip(label: string, strong = false): string {
  return `<span class="home-chip${strong ? ' strong' : ''}">${esc(label)}</span>`
}

function vramCard(): string {
  const bytes = state.hardware?.vramBytes ?? 0
  const total = bytes > 0 ? bytes / 2 ** 30 : 0
  const totalText = total ? `${total.toFixed(1)} GB` : '—'
  return `<div class="home-stat">
    <span class="home-stat-row"><b>${tx('Video memory')}</b><span>${totalText}</span></span>
    <span class="home-bar"><span style="width:${total ? 78 : 0}%"></span></span>
  </div>`
}

function consoleCard(): string {
  const current = activeConsoleProfile()
  const items: [string, string][] = [['series-s', 'Series S'], ['series-x', 'Series X'], ['ps5-pro', 'PS5 Pro']]
  return `<div class="home-stat home-console">
    <b>${tx('Device profile')}</b>
    <span class="home-seg" role="radiogroup" aria-label="${tx('Console profile')}">
      ${items.map(([id, label]) => `<button type="button" role="radio" aria-checked="${current === id}"
        data-seg-kind="launch" data-seg-key="console" data-seg-value="${id}">${label}</button>`).join('')}
    </span>
  </div>`
}

function neuralCard(): string {
  const on = settingValue('neural_rendering') === 'on'
  const usable = isNvidiaGpu()
  return `<div class="home-stat home-toggle">
    <span class="home-stat-col"><b>DLSS 5</b><small>${tx('Neural rendering')}</small></span>
    <button type="button" class="home-switch" role="switch" aria-checked="${on}" aria-label="DLSS 5"${usable ? '' : ' disabled'}
      data-seg-kind="setting" data-seg-key="neural_rendering" data-seg-value="${on ? 'off' : 'on'}"><span></span></button>
  </div>`
}

function updateCard(): string {
  const info = state.updateInfo
  const version = state.boot?.appVersion ?? ''
  const shortVersion = version.replace(/\.0$/, '')
  const available = info?.updateAvailable
  return `<div class="home-stat home-toggle">
    <span class="home-stat-col"><b>${tx('Updates')}</b><small dir="ltr">AHMAD v${esc(shortVersion)}</small></span>
    ${available
      ? `<button type="button" class="home-update" popovertarget="update-menu">${tx('Update to {0}', info!.latestVersion.replace(/\.0$/, ''))}</button>`
      : `<span class="home-ok">${tx('Up to date')} ✓</span>`}
  </div>`
}

function presetCards(): string {
  const presets = graphicsPresets()
  const current = presets.find(matchesPreset)
  const pending = state.hardwarePending || !state.settingsLoaded
  return presets.map(item => `<button type="button" class="home-preset" role="radio" aria-checked="${item === current}"
      data-action="graphics-preset" data-profile="${item.id}"${pending ? ' disabled' : ''}>
      <span class="home-preset-top"><b>${tx(item.label)}</b>${item === current ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>' : ''}</span>
      <small>${tx(presetNotes[item.id] ?? '')}</small>
    </button>`).join('')
}

function chips(): string {
  const list: string[] = []
  if (settingValue('neural_rendering') === 'on') list.push(chip('DLSS 5', true))
  if (activeConsoleProfile() === 'ps5-pro') list.push(chip('PS5 Pro', true))
  const mode = settingValue('upscaler_mode')
  if (mode === 'native' || mode === 'dlaa') list.push(chip(tx('Native 4K')))
  const fg = settingValue('frame_generation')
  if (fg && fg !== 'off' && fg !== 'default') list.push(chip(tx('Frame generation {0}', fg)))
  if (settingValue('ray_reconstruction') === 'on') list.push(chip(tx('Ray reconstruction')))
  const gpu = state.hardware?.gpu
  if (gpu) list.push(chip(compactGpuName(gpu)))
  return list.join('')
}

export const homePage: Page = {
  render() {
    return `<div class="home">
      <section class="home-hero">
        <img class="home-photo" src="${heroUrl}" alt="">
        <div class="home-tint" aria-hidden="true"></div>
        <span class="home-watermark" aria-hidden="true">AHMAD</span>
        <div class="home-copy">
          <span class="home-kicker">${tx('GTA VI · PC edition')}</span>
          <span class="home-latin" dir="ltr">AHMAD</span>
          <h1 class="home-name">أحمد</h1>
          <div class="home-chips">${chips()}</div>
          <div class="home-actions">
            <button type="button" class="home-play" data-action="topbar-launch">
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16l14-8z" fill="currentColor"/></svg>${tx('Play')}
            </button>
            <button type="button" class="home-secondary" data-tab="Saves">${tx('Saves')}</button>
          </div>
        </div>
      </section>
      <section class="home-quality" aria-label="${tx('Quality preset')}">
        <div class="home-head"><h2>${tx('Quality')}</h2><button type="button" class="link-btn" data-tab="Settings">${tx('All settings')} ←</button></div>
        <div class="home-presets" role="radiogroup" aria-label="${tx('Quality preset')}">${presetCards()}</div>
      </section>
      <section class="home-status" aria-label="${tx('Status')}">
        ${vramCard()}${consoleCard()}${neuralCard()}${updateCard()}
      </section>
    </div>`
  },
}
