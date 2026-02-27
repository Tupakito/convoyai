// ─────────────────────────────────────────────
//  history.js — Missions, historique, stats
// ─────────────────────────────────────────────
import { DB } from './db.js'
import { openModal } from './ui.js'

const $ = id => document.getElementById(id)

// ── Stats ───────────────────────────────────────
export function updateStats() {
  const ms = DB.missions()
  $('s-nb').textContent = ms.length
  const km = ms.reduce((a, m) => a + (m.distance_km || 0), 0)
  $('s-km').textContent = km > 999 ? Math.round(km / 1000) + 'k' : km
  $('s-eco').textContent = Math.round(ms.length * 12) + '€'
}

// ── Missions récentes (home) ────────────────────
export function renderRecent() {
  const ms = DB.missions().slice(0, 3)
  const el = $('recent-list')
  if (!el) return
  el.innerHTML = ms.length
    ? ms.map((m, i) => missionItem(m, i)).join('')
    : `<div class="empty-card">
        <div class="empty-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="opacity:.3">
            <path d="M5 17H3a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2"/>
            <rect x="7" y="14" width="10" height="6" rx="1"/>
            <path d="M5 9l2-4h10l2 4"/>
            <circle cx="7.5" cy="17" r="1.5"/>
            <circle cx="16.5" cy="17" r="1.5"/>
          </svg>
        </div>
        <p class="empty-text">Aucune mission · Commence par enregistrer un rapport vocal</p>
      </div>`
}

// ── Historique complet ──────────────────────────
export function renderHistory() {
  const ms = DB.missions()
  $('h-nb').textContent  = ms.length
  const km = ms.reduce((a, m) => a + (m.distance_km || 0), 0)
  $('h-km').textContent  = km > 999 ? Math.round(km / 1000) + 'k' : km
  $('h-eco').textContent = Math.round(ms.length * 12) + '€'
  const el = $('history-list')
  if (!ms.length) {
    el.innerHTML = `<div class="empty-card">
      <div class="empty-icon">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="opacity:.3">
          <rect x="3" y="4" width="18" height="18" rx="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
      </div>
      <p class="empty-text">Aucune mission enregistrée</p>
    </div>`
    return
  }
  el.innerHTML = `<div class="mission-list">${ms.map((m, i) => missionItem(m, i)).join('')}</div>`
}

// ── Item liste ──────────────────────────────────
function missionItem(m, i) {
  const d   = new Date(m.ts || m.timestamp || Date.now())
  const ds  = d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }).toUpperCase()
  const cls = m.statut === 'Livré' ? 'ok' : m.statut === 'Problème' ? 'err' : 'warn'
  const cam = m.photos?.length
    ? `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`
    : ''

  return `<div class="ml-item ${cls}-border" onclick="window._showDetail(${i})">
    <div class="ml-dot ${cls}"></div>
    <div class="ml-info">
      <div class="ml-route">${(m.depart || '?').toUpperCase()} → ${(m.arrivee || '?').toUpperCase()} ${cam}</div>
      <div class="ml-meta">${m.vehicule || 'Véhicule'} · ${ds}</div>
    </div>
    <div class="ml-chev">›</div>
  </div>`
}

// ── Détail mission ──────────────────────────────
export function showDetail(i) {
  const m = DB.missions()[i]
  if (!m) return

  const d   = new Date(m.ts || m.timestamp || Date.now())
  const cls = m.statut === 'Livré' ? 'ok' : m.statut === 'Problème' ? 'err' : 'warn'
  const photosHtml = m.photos?.length
    ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0">
        ${m.photos.map(p => `<img src="${p}" style="width:100%;border-radius:4px;">`).join('')}
      </div>`
    : ''

  $('modal-mission-body').innerHTML = `
    <div class="modal-handle"></div>
    <div class="modal-title">${(m.depart || '?').toUpperCase()} → ${(m.arrivee || '?').toUpperCase()}</div>
    <div class="modal-sub">${d.toLocaleString('fr-FR')} · ${m.vehicule || '—'}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
      <span class="rpt-badge ${cls}">${m.statut || '?'}</span>
      <span class="rpt-badge warn">${m.etat || '?'}</span>
      ${m.ref_mission ? `<span style="background:rgba(212,255,0,.1);color:var(--lime);padding:4px 10px;font-family:var(--f-mono);font-size:10px">REF: ${m.ref_mission}</span>` : ''}
    </div>
    ${photosHtml}
    <p style="font-family:var(--f-tech);font-size:13px;color:var(--t2);line-height:1.6;margin-bottom:12px">${m.etat_detail || ''}</p>
    ${m.observations && m.observations !== 'RAS' ? `<p style="font-family:var(--f-mono);font-size:11px;color:var(--t3);line-height:1.5;margin-bottom:12px">${m.observations}</p>` : ''}
    <div style="height:1px;background:var(--br);margin:14px 0"></div>
    <p style="font-family:var(--f-tech);font-size:13px;line-height:1.6">${m.resume || ''}</p>
    <button onclick="window._closeModal('modal-mission')" style="width:100%;margin-top:16px;background:none;border:1px solid var(--br);color:var(--t2);padding:14px;cursor:pointer;font-family:var(--f-mono);font-size:11px">FERMER</button>
  `
  openModal('modal-mission')
}
