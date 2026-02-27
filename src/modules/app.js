// ═══════════════════════════════════════════════════════
//   ConvoyAI v4 — Point d'entrée principal
//   Importe et orchestre tous les modules
// ═══════════════════════════════════════════════════════
import '../styles/base.css'
import '../styles/onboarding.css'
import '../styles/home.css'
import '../styles/record.css'
import '../styles/report.css'
import '../styles/history-profile.css'
import '../styles/overlays.css'

import { DB, APP } from './db.js'
import { goTo } from './nav.js'
import { buildWaveform, initSpeechRecognition, toggleRecord, forceResetAudio, setMode, openTextMode } from './record.js'
import { spawnObParticles, obNext, obSkip } from './onboarding.js'
import { renderReport, analyzeText, copyMsg, doQuickReturn } from './ai.js'
import { exportPDF, shareReport, saveReport } from './pdf.js'
import { handlePhoto, triggerPhoto, removePhoto, resetPhotos } from './photos.js'
import { renderRecent, renderHistory, updateStats, showDetail } from './history.js'
import { saveEdit, openModalEdit, exportCSV, clearAll } from './profile.js'
import { toast, openModal, closeModal, initModalDismiss, openReturnModal } from './ui.js'

// ── initApp — hydrate l'UI avec le profil ──────────────
export function initApp(p) {
  const fn = p.name.split(' ')[0]
  document.getElementById('hdr-name').innerHTML =
    fn.toUpperCase() + ' <span>' + p.name.split(' ').slice(1).join(' ') + '</span>'
  document.getElementById('hdr-av-init').textContent = p.name[0].toUpperCase()
  document.getElementById('prof-av').textContent      = p.name[0].toUpperCase()
  document.getElementById('prof-name').textContent    = p.name
  document.getElementById('prof-city').textContent    = '⊙ ' + p.city
  document.getElementById('home-date').textContent    = new Date()
    .toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
    .toUpperCase() + ' · ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  renderRecent()
  updateStats()
}

// ── BOOT ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  buildWaveform()
  initSpeechRecognition()
  spawnObParticles()
  initModalDismiss()

  const p = DB.profile()
  if (p) { initApp(p); goTo('home') } else { goTo('onboard') }

  // Service Worker PWA
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(console.error)
  }
})

// ── Quick return helpers ────────────────────────────────
function quickReturn() {
  openReturnModal(DB.profile()?.city)
}

async function doQuickReturnModal() {
  const from = document.getElementById('ret-from').value.trim()
  const to   = document.getElementById('ret-to').value.trim()
  if (!from || !to) { toast('Remplis les deux villes', 'err'); return }
  closeModal('modal-return')
  await doQuickReturn(from, to)
}

// ── Expose vers le HTML (onclick="...") ─────────────────
//    Vite + modules ES suppriment le scope global par défaut.
//    On expose explicitement les fonctions utilisées dans le HTML.
Object.assign(window, {
  // Nav
  goTo,

  // Onboarding
  obNext,
  obSkip,

  // Enregistrement
  toggleRecord,
  forceResetAudio,
  setMode,
  openTextMode,

  // Analyse
  analyzeText,

  // Report
  renderReport,
  shareReport,
  saveReport,
  exportPDF,

  // Photos
  triggerPhoto,
  _handlePhoto: handlePhoto,
  _removePhoto: removePhoto,
  _copyMsg:     copyMsg,

  // History
  _showDetail: showDetail,

  // Profile
  saveEdit,
  openModalEdit,
  exportCSV,
  clearAll,

  // Modals
  openModal,
  _closeModal: closeModal,
  quickReturn,
  doQuickReturnModal,

  // APP state (accessible depuis les inline handlers)
  APP,
})
