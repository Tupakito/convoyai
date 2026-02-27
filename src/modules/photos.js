// ─────────────────────────────────────────────
//  photos.js — Gestion photos justificatives
// ─────────────────────────────────────────────
import { APP } from './db.js'

const CAMERA_SVG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`

export function resetPhotos() {
  APP.photos = [null, null, null, null]
  document.querySelectorAll('.photo-slot').forEach((slot, i) => {
    slot.classList.remove('has-image')
    slot.innerHTML = `
      <input type="file" id="photo-${i}" accept="image/*"
        onchange="window._handlePhoto(this, ${i})"
        style="position:absolute;inset:0;opacity:0;cursor:pointer">
      <span class="photo-icon">${CAMERA_SVG}</span>
      <span class="photo-hint">Ajouter</span>`
  })
}

export function triggerPhoto(idx) {
  document.getElementById(`photo-${idx}`)?.click()
}

export function handlePhoto(input, idx) {
  if (!input.files?.[0]) return
  const reader = new FileReader()
  reader.onload = (e) => {
    APP.photos[idx] = e.target.result
    const slot = document.querySelectorAll('.photo-slot')[idx]
    slot.classList.add('has-image')
    slot.innerHTML = `
      <img src="${e.target.result}" alt="Photo ${idx + 1}">
      <button class="remove-btn" onclick="event.stopPropagation();window._removePhoto(${idx})">×</button>`
    if (APP.currentReport) APP.currentReport.photos = APP.photos.filter(Boolean)
  }
  reader.readAsDataURL(input.files[0])
}

export function removePhoto(idx) {
  APP.photos[idx] = null
  const slot = document.querySelectorAll('.photo-slot')[idx]
  slot.classList.remove('has-image')
  slot.innerHTML = `
    <input type="file" id="photo-${idx}" accept="image/*"
      onchange="window._handlePhoto(this, ${idx})"
      style="position:absolute;inset:0;opacity:0;cursor:pointer">
    <span class="photo-icon">${CAMERA_SVG}</span>
    <span class="photo-hint">Ajouter</span>`
  if (APP.currentReport) APP.currentReport.photos = APP.photos.filter(Boolean)
}
