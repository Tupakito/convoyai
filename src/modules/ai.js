// ─────────────────────────────────────────────
//  ai.js — Analyse IA + rendu rapport
// ─────────────────────────────────────────────
import { APP, DB } from './db.js'
import { goTo } from './nav.js'
import { toast } from './ui.js'
import { showProc, hideProc, updateProcStep } from './ui.js'

const $ = id => document.getElementById(id)

// ── Analyse IA ─────────────────────────────────
export async function analyzeText(raw) {
  raw = raw?.trim()
  if (!raw || raw.length < 5) { toast('Décris ta mission d\'abord', 'err'); return }

  const p    = DB.profile()
  const home = p?.city || 'inconnue'
  const date = new Date().toLocaleDateString('fr-FR')
  const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

  showProc([
    'Analyse du texte...',
    'Extraction données...',
    'Recherche retours temps réel...',
    'Génération rapport...',
  ])

  try {
    // 1. Appel IA
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5',
        max_tokens: 2500,
        system: `Tu es un expert en logistique automobile. Analyse ce message et génère un rapport JSON strict.
Ville domicile convoyeur: ${home}
Date: ${date} à ${time}

Réponds UNIQUEMENT avec un JSON valide:
{
  "depart":"ville départ",
  "arrivee":"ville arrivée",
  "vehicule":"marque modèle",
  "etat":"RAS|Impeccable|Rayure mineure|Dommage|À vérifier",
  "etat_detail":"description état",
  "heure":"HH:MM",
  "observations":"observations ou RAS",
  "statut":"Livré|En cours|Problème",
  "distance_km":350,
  "resume":"Résumé professionnel 1-2 phrases."
}`,
        messages: [{ role: 'user', content: raw }],
      }),
    })

    if (!res.ok) throw new Error('Erreur IA ' + res.status)
    const data = await res.json()

    let txt = data.content?.find(b => b.type === 'text')?.text || ''
    txt = txt.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim()
    const match = txt.match(/\{[\s\S]*\}/)
    if (match) txt = match[0]
    const rpt = JSON.parse(txt)

    // 2. Transports temps réel
    updateProcStep(2, 'Recherche transports temps réel...')
    let transportData = null
    try {
      const tres = await fetch(`/api/transport?from=${encodeURIComponent(rpt.arrivee)}&to=${encodeURIComponent(home)}`)
      if (tres.ok) transportData = await tres.json()
    } catch (e) { console.error('Transport API error', e) }

    // 3. Construction rapport final
    rpt.raw    = raw
    rpt.ts     = Date.now()
    rpt.id     = 'm' + Date.now()
    rpt.photos = []

    rpt.retour = buildRetourOptions(transportData, rpt.arrivee, home)

    APP.currentReport = rpt
    hideProc()
    renderReport(rpt)
    goTo('report')

  } catch (e) {
    console.error(e)
    hideProc()
    toast('Erreur: ' + (e.message || 'Réessaie'), 'err')
  }
}

function buildRetourOptions(transportData, from, to) {
  const f = encodeURIComponent(from)
  const t = encodeURIComponent(to)

  if (transportData?.options) {
    return {
      besoin: true,
      depart: from,
      destination: to,
      options: transportData.options.map(o => ({
        type:     o.type,
        detail:   o.detail,
        duree:    o.duration || o.duree,
        prix:     o.price ? `${o.price}€` : o.prix,
        url:      o.url,
        best:     o.best,
        realTime: o.realTime || false,
      })),
    }
  }

  return {
    besoin: true,
    depart: from,
    destination: to,
    options: [
      { type: 'Train SNCF', detail: 'TGV ou TER', duree: '~', prix: 'dès 15€', url: `https://www.sncf-connect.com/app/trips/search?originLabel=${f}&destinationLabel=${t}`, best: true,  realTime: false },
      { type: 'BlaBlaCar', detail: 'Covoiturage', duree: '~', prix: 'dès 8€',  url: `https://www.blablacar.fr/search?fn=${f}&tn=${t}`,                                       best: false, realTime: false },
      { type: 'FlixBus',   detail: 'Bus direct',  duree: '~', prix: 'dès 5€',  url: 'https://www.flixbus.fr',                                                                  best: false, realTime: false },
    ],
  }
}

// ── Transport icon ──────────────────────────────
export function getTransportIcon(type) {
  const t = (type || '').toLowerCase()

  if (t.includes('train') || t.includes('tgv') || t.includes('sncf') || t.includes('ter'))
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 11h16"/><path d="M12 4v7"/><circle cx="8.5" cy="17.5" r="1.5"/><circle cx="15.5" cy="17.5" r="1.5"/><path d="M8 21l1-3"/><path d="M16 21l-1-3"/></svg>`

  if (t.includes('blabla') || t.includes('covoit') || t.includes('voiture'))
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17H3a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="6" rx="1"/><path d="M5 9l2-4h10l2 4"/><circle cx="7.5" cy="17" r="1.5"/><circle cx="16.5" cy="17" r="1.5"/></svg>`

  if (t.includes('bus') || t.includes('flix'))
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 11h20"/><path d="M7 4v7"/><path d="M17 4v7"/><circle cx="7" cy="18" r="1"/><circle cx="17" cy="18" r="1"/><path d="M5 4h14"/></svg>`

  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`
}

// ── Render Report ───────────────────────────────
export function renderReport(r) {
  const d  = new Date(r.ts || Date.now())
  const ds = d.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase()
  const ts = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  const sc = r.statut === 'Livré' ? 'ok' : r.statut === 'Problème' ? 'err' : 'warn'
  const ec = (r.etat === 'RAS' || r.etat === 'Impeccable') ? 'ok' : r.etat?.toLowerCase().includes('rayure') ? 'warn' : 'err'

  const retHTML = buildRetHTML(r, ts)
  const clientMsg = `Bonjour, votre ${r.vehicule || 'véhicule'} a bien été livré à ${r.arrivee} à ${r.heure || ts}${r.etat === 'RAS' || r.etat === 'Impeccable' ? ' en parfait état.' : ' — ' + r.etat_detail}. Bonne journée !`

  $('report-content').innerHTML = `
<div class="rpt-hero">
  <div class="rpt-status-row">
    <span class="rpt-badge ${sc}">${r.statut || '?'}</span>
    <span class="rpt-time">${ts} · ${ds}</span>
  </div>
  <div class="rpt-route">${r.depart || '?'}<span class="arrow"> → </span>${r.arrivee || '?'}</div>
  <div class="rpt-vehicle">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:4px"><path d="M5 17H3a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="6" rx="1"/><path d="M5 9l2-4h10l2 4"/><circle cx="7.5" cy="17" r="1.5"/><circle cx="16.5" cy="17" r="1.5"/></svg>
    ${r.vehicule || 'Véhicule non précisé'}${r.ref_mission ? ` · <span style="color:var(--lime)">REF: ${r.ref_mission}</span>` : ''}
  </div>
</div>

<div class="detail-card">
  <div class="dc-header">DÉTAILS MISSION</div>
  <div class="dc-row">
    <div class="dc-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
    <div><div class="dc-label">HEURE LIVRAISON</div><div class="dc-value">${r.heure || 'À préciser'}</div></div>
  </div>
  <div class="dc-row">
    <div class="dc-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></div>
    <div><div class="dc-label">ÉTAT VÉHICULE</div><div class="dc-value ${ec}">${r.etat || '?'} — ${r.etat_detail || 'Aucun détail'}</div></div>
  </div>
  ${r.observations && r.observations !== 'RAS' ? `
  <div class="dc-row">
    <div class="dc-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/></svg></div>
    <div><div class="dc-label">OBSERVATIONS</div><div class="dc-value">${r.observations}</div></div>
  </div>` : ''}
  <div class="dc-row">
    <div class="dc-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="12" x2="22" y2="12"/><polyline points="9 4 2 12 9 20"/><polyline points="15 4 22 12 15 20"/></svg></div>
    <div><div class="dc-label">DISTANCE EST.</div><div class="dc-value">${r.distance_km || '?'} km</div></div>
  </div>
</div>

<div class="detail-card">
  <div class="dc-header">RÉSUMÉ PROFESSIONNEL</div>
  <div style="padding:14px 16px;font-family:var(--f-tech);font-size:13px;line-height:1.7">${r.resume || 'Convoyage effectué.'}</div>
</div>

${retHTML}

<div class="client-card" onclick="window._copyMsg('${encodeURIComponent(clientMsg)}')">
  <div class="cc-header">
    <span>MESSAGE CLIENT</span>
    <span class="cc-copy"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> COPIER</span>
  </div>
  <div class="cc-text">${clientMsg}</div>
</div>

<div style="margin-bottom:16px;background:rgba(212,255,0,.03);border:1px solid rgba(212,255,0,.1);padding:14px;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)">
  <div style="font-family:var(--f-mono);font-size:10px;color:var(--t3);text-transform:uppercase;letter-spacing:.1em;margin-bottom:8px">// LIER À UNE PLATEFORME</div>
  <input style="width:100%;background:var(--s2);border:1px solid var(--br);color:var(--t1);padding:10px 12px;font-family:var(--f-mono);font-size:12px;outline:none;clip-path:polygon(4px 0,100% 0,100% calc(100% - 4px),calc(100% - 4px) 100%,0 100%,0 4px)"
    type="text" placeholder="N° mission Hiflow / Driiveme / Onlogist (optionnel)"
    id="ref-input" oninput="if(window.APP?.currentReport) window.APP.currentReport.ref_mission=this.value"/>
</div>
`
}

function buildRetHTML(r, ts) {
  if (!r.retour?.besoin || !r.retour?.options?.length) return ''
  return `<div class="return-card">
  <div class="ret-header">OPTIONS DE RETOUR
    <div class="ret-route">${r.retour.depart || r.arrivee} → ${r.retour.destination || '—'}</div>
  </div>
  ${r.retour.options.map(o => `
    <div class="ret-option${o.best ? ' best' : ''}" onclick="window.open('${o.url}','_blank')">
      <div class="ret-icon">${getTransportIcon(o.type)}</div>
      <div class="ret-info">
        <div class="ret-type">${o.type}</div>
        <div class="ret-details">${o.detail} · ${o.duree}</div>
      </div>
      <div>
        <div class="ret-price-real">${o.prix}</div>
        <div class="ret-price-est">${o.realTime ? '✓ Temps réel' : 'Estimation'}</div>
        <div class="ret-link">↗ RÉSERVER</div>
      </div>
    </div>`).join('')}
</div>`
}

export async function copyMsg(enc) {
  try {
    await navigator.clipboard.writeText(decodeURIComponent(enc))
    toast('Message copié ✓', 'info')
  } catch {
    toast('Copie échouée', 'err')
  }
}

// Quick return (depuis la home)
export async function doQuickReturn(from, to) {
  const { showProc, hideProc } = await import('./ui.js')
  showProc(['Recherche transports temps réel...', 'Calcul distances...', 'Génération options...'])

  try {
    const res = await fetch(`/api/transport?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
    const data = await res.json()
    hideProc()

    const fake = {
      depart: '—', arrivee: from, vehicule: '—', etat: 'RAS',
      etat_detail: '', heure: '—', observations: 'RAS', statut: 'Livré',
      distance_km: 0, resume: `Recherche retour depuis ${from} vers ${to}.`,
      retour: buildRetourOptions(data, from, to),
      ts: Date.now(), id: 'ret' + Date.now(), raw: '',
    }

    APP.currentReport = fake
    renderReport(fake)
    goTo('report')
  } catch (e) {
    hideProc()
    toast('Erreur recherche transport', 'err')
  }
}
