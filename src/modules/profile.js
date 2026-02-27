// ─────────────────────────────────────────────
//  profile.js — Profil, CSV, reset
// ─────────────────────────────────────────────
import { DB } from './db.js'
import { openModal, closeModal, toast } from './ui.js'
import { renderRecent, updateStats } from './history.js'
import { initApp } from './app.js'

const $ = id => document.getElementById(id)

export function saveEdit() {
  const n = $('edit-name').value.trim()
  const c = $('edit-city').value.trim()
  if (!n || !c) { toast('Remplis tous les champs', 'err'); return }
  DB.set('cai_p', { ...DB.profile(), name: n, city: c })
  initApp({ name: n, city: c })
  closeModal('modal-edit')
  toast('Profil mis à jour ✓', 'info')
}

export function openModalEdit() {
  const p = DB.profile()
  if (p) { $('edit-name').value = p.name; $('edit-city').value = p.city }
  openModal('modal-edit')
}

export function exportCSV() {
  const ms = DB.missions()
  if (!ms.length) { toast('Aucune mission', 'err'); return }

  const headers = ['Date', 'Départ', 'Arrivée', 'Véhicule', 'État', 'Statut', 'Km', 'Observations', 'Réf', 'Photos']
  const rows = ms.map(m => [
    new Date(m.ts || m.timestamp).toLocaleDateString('fr-FR'),
    m.depart || '',
    m.arrivee || '',
    m.vehicule || '',
    m.etat || '',
    m.statut || '',
    m.distance_km || 0,
    m.observations || '',
    m.ref_mission || '',
    (m.photos || []).length,
  ])

  const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n')
  const a   = document.createElement('a')
  a.href    = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
  a.download = 'convoyai_missions.csv'
  a.click()
  toast('Export CSV ✓', 'info')
}

export function clearAll() {
  if (!confirm('Effacer tout l\'historique ? Irréversible.')) return
  DB.set('cai_m', [])
  renderRecent()
  updateStats()
  toast('Historique effacé', 'info')
}
