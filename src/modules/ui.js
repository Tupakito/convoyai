// ─────────────────────────────────────────────
//  ui.js — Toast, modals, overlay processing
// ─────────────────────────────────────────────

const $ = id => document.getElementById(id)

// ── Toast ───────────────────────────────────────
let toastTO
export function toast(msg, type = 'info', duration = 3400) {
  const t  = $('toast')
  const ti = $('toast-inner')
  ti.textContent = msg
  t.className = `toast show ${type}`
  clearTimeout(toastTO)
  toastTO = setTimeout(() => { t.className = 'toast' }, duration)
}

// ── Modals ──────────────────────────────────────
export function openModal(id)  { $(id)?.classList.add('open') }
export function closeModal(id) { $(id)?.classList.remove('open') }

export function initModalDismiss() {
  document.addEventListener('click', e => {
    if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('open')
  })
}

// ── Processing overlay ──────────────────────────
let procTimer = null

export function showProc(labels = []) {
  $('proc-overlay').classList.add('show')
  ;['ps0', 'ps1', 'ps2', 'ps3'].forEach((id, i) => {
    const el = $(id)
    el.className = 'proc-step'
    if (labels[i]) $(`${id}-lbl`).textContent = labels[i]
  })

  let cur = 0
  const adv = () => {
    if (cur > 0) $('ps' + (cur - 1)).classList.add('done')
    if (cur < 4) {
      $('ps' + cur).classList.add('active')
      cur++
      if (cur < 4) procTimer = setTimeout(adv, 800)
    }
  }
  procTimer = setTimeout(adv, 100)
}

export function updateProcStep(idx, label) {
  $(`ps${idx}-lbl`).textContent = label
}

export function hideProc() {
  clearTimeout(procTimer)
  $('proc-overlay').classList.remove('show')
}

// ── Quick return modal ──────────────────────────
export function openReturnModal(city) {
  const input = $('ret-to')
  if (input && city) input.value = city
  openModal('modal-return')
}
