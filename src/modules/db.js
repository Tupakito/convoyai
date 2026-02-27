// ─────────────────────────────────────────────
//  db.js — Persistance localStorage + état global
// ─────────────────────────────────────────────

export const DB = {
  get: (k, d = null) => {
    try {
      const v = localStorage.getItem(k)
      return v !== null ? JSON.parse(v) : d
    } catch { return d }
  },
  set: (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)) } catch {}
  },
  profile:  () => DB.get('cai_p'),
  missions: () => DB.get('cai_m', []),
  push: (m) => {
    const ms = DB.missions()
    ms.unshift(m)
    DB.set('cai_m', ms)
  },
}

export const APP = {
  currentReport: null,
  photos: [null, null, null, null],
  recognition: null,
  isRecording: false,
  audioContext: null,
}
