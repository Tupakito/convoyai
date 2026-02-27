// ─────────────────────────────────────────────
//  nav.js — Routing entre les écrans
// ─────────────────────────────────────────────
import { APP } from './db.js'
import { renderHistory, renderRecent, updateStats } from './history.js'
import { resetRecord } from './record.js'
import { resetPhotos } from './photos.js'

const $ = id => document.getElementById(id)

const NAV_IDS = {
  home:    'nav-home',
  record:  'nav-record',
  history: 'nav-history',
  profile: 'nav-profile',
}

export function goTo(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'))
  const s = $('s-' + id)
  if (s) s.classList.add('active')

  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'))
  const nv = $(NAV_IDS[id])
  if (nv) nv.classList.add('active')

  $('bottom-nav').style.display = ['record', 'report', 'onboard'].includes(id) ? 'none' : ''

  if (id === 'history') renderHistory()
  if (id === 'home')    { renderRecent(); updateStats() }
  if (id === 'record')  resetRecord()
  if (id === 'report')  {
    $('photo-section').style.display = APP.currentReport ? 'block' : 'none'
    resetPhotos()
  }
}
