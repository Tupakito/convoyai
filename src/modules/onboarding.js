// ─────────────────────────────────────────────
//  onboarding.js — Walkthrough 5 étapes
// ─────────────────────────────────────────────
import { DB } from './db.js'
import { goTo } from './nav.js'
import { initApp } from './app.js'
import { toast } from './ui.js'

let obStep = 0
const OB_TOTAL = 5

function obUpdateUI() {
  document.getElementById('ob-track').style.transform = `translateX(-${obStep * 20}%)`

  document.querySelectorAll('.ob-dot').forEach((d, i) => {
    d.classList.toggle('active', i === obStep)
  })

  const btn = document.getElementById('ob-next-btn')
  if (btn) btn.textContent = obStep === OB_TOTAL - 1 ? 'DÉMARRER' : 'SUIVANT'

  const skip = document.getElementById('ob-skip-btn')
  if (skip) skip.style.display = obStep === OB_TOTAL - 1 ? 'none' : ''
}

export function obNext() {
  if (obStep < OB_TOTAL - 1) {
    obStep++
    obUpdateUI()
    return
  }

  // Dernière étape — validation formulaire
  const n = document.getElementById('ob-name')?.value.trim()
  const c = document.getElementById('ob-city')?.value.trim()

  if (!n || !c) {
    ;['ob-name', 'ob-city'].forEach(id => {
      const el = document.getElementById(id)
      if (el && !el.value.trim()) {
        el.style.animation = 'none'
        el.offsetWidth // reflow
        el.style.animation = 'obShake .35s ease'
        el.style.borderColor = 'var(--err)'
        setTimeout(() => { el.style.borderColor = ''; el.style.animation = '' }, 700)
      }
    })
    toast('Remplis ton prénom et ta ville', 'err')
    return
  }

  DB.set('cai_p', { name: n, city: c })
  initApp({ name: n, city: c })

  const ob = document.getElementById('s-onboard')
  ob.style.transition = 'opacity .5s, transform .5s'
  ob.style.opacity = '0'
  ob.style.transform = 'scale(.97)'
  setTimeout(() => {
    goTo('home')
    ob.style.opacity = ''
    ob.style.transform = ''
  }, 450)

  toast(`Bienvenue ${n.split(' ')[0]} !`, 'info')
}

export function obSkip() {
  obStep = OB_TOTAL - 1
  obUpdateUI()
}

export function spawnObParticles() {
  const container = document.getElementById('ob-particles')
  if (!container) return

  for (let i = 0; i < 20; i++) {
    const p = document.createElement('div')
    const size  = 2 + Math.random() * 4
    const x     = Math.random() * 100
    const delay = Math.random() * 6
    const dur   = 3.5 + Math.random() * 4
    const colors = ['var(--lime)', 'var(--cyan)', 'rgba(212,255,0,.4)']
    const color  = colors[Math.floor(Math.random() * colors.length)]
    p.style.cssText = `position:absolute;left:${x}%;bottom:-10px;width:${size}px;height:${size}px;border-radius:50%;background:${color};opacity:0;animation:obParticle ${dur}s ${delay}s linear infinite;`
    container.appendChild(p)
  }

  const style = document.createElement('style')
  style.textContent = `
    @keyframes obParticle {
      0%   { transform:translateY(0); opacity:0 }
      10%  { opacity:.6 }
      90%  { opacity:.2 }
      100% { transform:translateY(-${window.innerHeight}px); opacity:0 }
    }
    @keyframes obShake {
      0%,100% { transform:translateX(0) }
      20%,60%  { transform:translateX(-8px) }
      40%,80%  { transform:translateX(8px) }
    }
  `
  document.head.appendChild(style)
}
