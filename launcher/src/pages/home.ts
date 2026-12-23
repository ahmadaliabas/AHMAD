import faceUrl from '../assets/ahmad-face.jpg'
import heroUrl from '../assets/ahmad-hero.jpg'
import { currentSaves, listSaveBackups, type CurrentSaves, type SaveBackup } from '../api/saves'
import { activeConsoleProfile, graphicsPresets, matchesPreset } from '../graphics-presets'
import { settingValue, tx } from '../render'
import { state } from '../state'
import { esc } from '../ui'
import { views, type Page } from '../views'

// Streaming-style home: a full-bleed portrait hero with the play button, and the player's
// real saves underneath as a row of "episodes" (the live save first, then backups).

const presetNames: Record<string, string> = {
  'max-fps': 'Fast',
  performance: 'Smooth',
  balanced: 'High',
  quality: 'Maximum',
}

let saves: { dataDir: string; current?: CurrentSaves; backups?: SaveBackup[] } | null = null
let loading = ''

function loadSaves(): void {
  const dataDir = state.config.paths.dataDir
  if (!dataDir || saves?.dataDir === dataDir || loading === dataDir) return
  loading = dataDir
  const next: NonNullable<typeof saves> = { dataDir }
  void Promise.allSettled([currentSaves(dataDir), listSaveBackups(dataDir)]).then(([current, backups]) => {
    loading = ''
    if (current.status === 'fulfilled') next.current = current.value
    if (backups.status === 'fulfilled') next.backups = backups.value
    saves = next
    if (state.tab === 'Home' && dataDir === state.config.paths.dataDir) views.renderPane()
  })
}

function when(seconds: number | null | undefined): string {
  if (!seconds) return ''
  const date = new Date(seconds * 1000)
  const diff = (Date.now() - date.getTime()) / 1000
  if (diff < 3600) return tx('Just now')
  if (diff < 86400) return tx('{0} h ago', String(Math.floor(diff / 3600)))
  if (diff < 86400 * 7) return tx('{0} d ago', String(Math.floor(diff / 86400)))
  return date.toLocaleDateString('ar-IQ-u-nu-latn', { day: 'numeric', month: 'long' })
}

function episode(title: string, big: string, meta: string, live: boolean, index: number): string {
  return `<button type="button" class="ep${live ? ' is-live' : ''}" data-tab="Saves" style="--i:${index}">
    <span class="ep-big" aria-hidden="true">${esc(big)}</span>
    <span class="ep-text"><b>${esc(title)}</b><small>${esc(meta)}</small></span>
    ${live ? '<span class="ep-bar" aria-hidden="true"></span>' : ''}
  </button>`
}

function month(seconds: number): string {
  return new Date(seconds * 1000).toLocaleDateString('ar-IQ-u-nu-latn', { month: 'long' })
}

function day(seconds: number | null | undefined): string {
  return seconds ? String(new Date(seconds * 1000).getDate()) : ''
}

function savesRow(): string {
  loadSaves()
  const items: string[] = []
  const current = saves?.current
  if (current && current.slots > 0) {
    items.push(episode(current.label && !/^SARC\d*$/i.test(current.label) ? current.label : tx('Current game'), day(current.newest),
      `${tx('{0} saves', String(current.slots))}${current.newest ? ` · ${when(current.newest)}` : ''}`, true, 0))
  }
  for (const backup of (saves?.backups ?? []).slice(0, 5 - items.length)) {
    items.push(episode(tx('Backup'), day(backup.created), `${month(backup.created)} · ${when(backup.created)}`, false, items.length))
  }
  const body = items.length
    ? `<div class="eps">${items.join('')}</div>`
    : `<div class="eps-empty"><span>${saves ? tx('No saves yet. Play once and they show up here.') : tx('Loading saves…')}</span></div>`
  return `<section class="row" aria-label="${tx('Saves')}">
    <div class="row-head"><h2>${tx('Saves')}</h2><button type="button" class="row-more" data-tab="Saves">${tx('Show all')}</button></div>
    ${body}
  </section>`
}

function facts(): string {
  const current = graphicsPresets().find(matchesPreset)
  const mode = settingValue('upscaler_mode')
  const profile = activeConsoleProfile()
  const profileName = profile === 'ps5-pro' ? 'PS5 Pro' : profile === 'series-x' ? 'Series X' : 'Series S'
  const update = state.updateInfo
  return `<div class="hero-facts">
    ${update?.updateAvailable
      ? `<button type="button" class="fact-new" popovertarget="update-menu">${tx('Update to {0}', update.latestVersion.replace(/\.0$/, ''))}</button>`
      : `<span class="fact-ok">${tx('Up to date')}</span>`}
    <span>${tx(current ? presetNames[current.id] ?? current.label : 'Custom')}</span>
    <span dir="ltr">${mode === 'native' || mode === 'dlaa' ? 'Native 4K' : 'DLSS'}</span>
    <span class="fact-box" dir="ltr">${profileName}</span>
    ${settingValue('neural_rendering') === 'on' ? '<span dir="ltr">DLSS 5</span>' : ''}
  </div>`
}

export const homePage: Page = {
  render() {
    return `<div class="stream">
      <section class="hero">
        <div class="hero-art" aria-hidden="true"><img src="${heroUrl}" alt=""></div>
        <button type="button" class="hero-tg" data-action="open-link" data-link="telegram" dir="rtl">
          <img src="${faceUrl}" alt=""><span class="hero-tg-text"><b>${tx('Contact and support')}</b><small dir="ltr">t.me/ahmad1996p</small></span>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.2l-4.7-1.5c-1-.3-1-1 .2-1.5L20.6 3c.9-.3 1.6.2 1.3 1.3Z"/></svg>
        </button>
        <div class="hero-copy">
          <div class="hero-kicker"><span class="hero-a" dir="ltr">A</span>${tx('Ahmad edition')}</div>
          <h1 class="hero-name">أحمد</h1>
          ${facts()}
          <div class="hero-actions">
            <button type="button" class="hero-play" id="home-play" data-action="topbar-launch">
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16l14-8z" fill="currentColor"/></svg><span>${tx('Play')}</span>
            </button>
            <button type="button" class="hero-more" id="home-more" popovertarget="launch-menu" aria-label="${tx('More launch options')}" title="${tx('More launch options')}">
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
            <button type="button" class="hero-ghost" data-tab="Settings">${tx('Settings')}</button>
          </div>
        </div>
      </section>
      ${savesRow()}
    </div>`
  },
}

// The action bar owns the launch state; the hero button mirrors it.
export function syncHomePlay(main: HTMLButtonElement): void {
  const play = document.getElementById('home-play') as HTMLButtonElement | null
  if (!play) return
  // Settings and the update check settle after the first draw; keep the facts current.
  const shown = document.querySelector('.hero-facts')
  const next = facts()
  if (shown && shown.outerHTML.replace(/\s+/g, ' ') !== next.replace(/\s+/g, ' ')) shown.outerHTML = next
  play.innerHTML = main.innerHTML
  play.disabled = main.disabled
  play.title = main.title
  play.classList.toggle('is-running', main.classList.contains('is-running'))
  const more = document.getElementById('launch-more') as HTMLButtonElement | null
  const homeMore = document.getElementById('home-more') as HTMLButtonElement | null
  if (more && homeMore) {
    homeMore.hidden = more.hidden
    homeMore.disabled = more.disabled
  }
}
