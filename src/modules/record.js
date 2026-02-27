// ─────────────────────────────────────────────
//  record.js — Enregistrement vocal & waveform
// ─────────────────────────────────────────────
import { APP } from './db.js'
import { goTo } from './nav.js'
import { toast } from './ui.js'
import { analyzeText } from './ai.js'

const $ = id => document.getElementById(id)

// ── Waveform ───────────────────────────────────
export function buildWaveform() {
  const c = $('waveform')
  c.innerHTML = ''
  for (let i = 0; i < 52; i++) {
    const b = document.createElement('div')
    b.className = 'wv-bar'
    b.style.height = '4px'
    c.appendChild(b)
  }
}

let wvTimer = null
export function animateWaveform(live) {
  const bars = document.querySelectorAll('.wv-bar')
  if (wvTimer) clearInterval(wvTimer)
  wvTimer = setInterval(() => {
    bars.forEach(b => {
      if (live) {
        b.style.height = (4 + Math.random() * 48) + 'px'
        b.classList.add('live')
      } else {
        b.style.height = '4px'
        b.classList.remove('live')
      }
    })
  }, 80)
}

// ── Speech Recognition ─────────────────────────
export function initSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SpeechRecognition) {
    console.warn('Web Speech API not supported')
    $('rec-outer')?.style.setProperty('opacity', '0.5')
    $('rec-status').textContent = 'Vocal non supporté'
    $('rec-hint').textContent   = 'Utilise le mode Clavier'
    return
  }

  APP.recognition = new SpeechRecognition()
  APP.recognition.continuous      = true
  APP.recognition.interimResults  = true
  APP.recognition.lang            = 'fr-FR'
  APP.recognition.maxAlternatives = 1

  APP.recognition.onstart = () => {
    APP.isRecording = true
    $('btn-reset-audio')?.classList.remove('show')
  }

  APP.recognition.onresult = (event) => {
    let final = '', interim = ''
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const t = event.results[i][0].transcript
      if (event.results[i].isFinal) final += t
      else interim += t
    }
    const ta = $('transcript-ta')
    if (!ta) return
    if (final) { ta.value += final + ' '; ta.scrollTop = ta.scrollHeight }
    if (interim && !final) ta.placeholder = 'Écoute... ' + interim
  }

  APP.recognition.onerror = (event) => {
    APP.isRecording = false
    switch (event.error) {
      case 'not-allowed':
        toast('[Micro] Permission refusée. Autorise dans les paramètres.', 'err', 6000)
        $('btn-reset-audio')?.classList.add('show')
        stopRecordUI()
        break
      case 'no-speech':
        toast('Pas de voix détectée. Réessaie.', 'err')
        stopRecordUI()
        break
      case 'audio-capture':
        toast('[Micro] Aucun micro détecté.', 'err')
        $('btn-reset-audio')?.classList.add('show')
        stopRecordUI()
        break
      case 'network':
        toast('Erreur réseau Speech API.', 'err')
        stopRecordUI()
        break
      case 'aborted':
        stopRecordUI()
        break
      default:
        toast('Erreur micro: ' + event.error, 'err')
        stopRecordUI()
    }
  }

  APP.recognition.onend = () => {
    if (APP.isRecording) {
      try { APP.recognition.start() }
      catch (e) { APP.isRecording = false; stopRecordUI() }
    }
  }
}

export function forceResetAudio() {
  APP.isRecording = false
  if (APP.recognition) {
    try { APP.recognition.abort() } catch {}
    try { APP.recognition.stop()  } catch {}
  }
  stopRecordUI()
  clearInterval(recInterval)
  initSpeechRecognition()
  $('btn-reset-audio')?.classList.remove('show')
  toast('Micro réinitialisé. Réessaie.', 'info')
}

// ── Record UI ──────────────────────────────────
let recInterval = null
let recSecs     = 0

export function resetRecord() {
  if (APP.isRecording) stopRecord()
  $('transcript-block').classList.remove('show')
  $('text-block').classList.remove('show')
  $('rec-outer').classList.remove('rec-live')
  $('rec-icon-mic').style.display  = ''
  $('rec-icon-stop').style.display = 'none'
  $('rec-timer').classList.remove('show')
  $('rec-status').textContent  = 'Appuie pour enregistrer'
  $('rec-hint').textContent    = 'Décris : ville départ → arrivée, véhicule, état, heure'
  $('vocal-stage').style.display = ''
  $('transcript-ta').value       = ''
  $('transcript-ta').placeholder = 'Transcription en cours...'
  $('btn-reset-audio')?.classList.remove('show')
  setMode('vocal')
  animateWaveform(false)
}

export function setMode(m) {
  $('m-vocal').classList.toggle('active', m === 'vocal')
  $('m-text').classList.toggle('active',  m === 'text')
  $('vocal-stage').style.display = m === 'vocal' ? '' : 'none'
  $('text-block').classList.toggle('show', m === 'text')
  if (m === 'vocal') $('transcript-block').classList.remove('show')
}

export function openTextMode() {
  goTo('record')
  setMode('text')
}

export function toggleRecord() {
  APP.isRecording ? stopRecord() : startRecord()
}

export async function startRecord() {
  if (!APP.recognition) {
    toast('Navigateur incompatible (Chrome/Edge/Safari requis)', 'err')
    return
  }
  if (location.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(location.hostname)) {
    toast('Le micro nécessite HTTPS (sauf en local)', 'err')
    return
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    stream.getTracks().forEach(t => t.stop())
  } catch (err) {
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      toast('[Micro] Permission refusée.', 'err', 5000)
      $('btn-reset-audio')?.classList.add('show')
    } else if (err.name === 'NotFoundError') {
      toast('[Micro] Aucun micro détecté.', 'err')
    } else {
      toast('[Micro] Erreur: ' + err.name, 'err')
    }
    return
  }

  try {
    if (!$('transcript-ta').value) $('transcript-ta').placeholder = 'Écoute en cours...'
    APP.recognition.start()
    APP.isRecording = true
    recSecs = 0

    $('rec-outer').classList.add('rec-live')
    $('rec-icon-mic').style.display  = 'none'
    $('rec-icon-stop').style.display = ''
    $('rec-timer').classList.add('show')
    $('rec-status').textContent  = 'Enregistrement...'
    $('rec-status').style.color  = 'var(--err)'
    $('rec-hint').textContent    = 'Parle clairement · Clique le bouton rouge pour arrêter'
    $('transcript-block').classList.add('show')

    recInterval = setInterval(() => {
      recSecs++
      $('rec-timer').textContent = String(Math.floor(recSecs / 60)).padStart(2, '0') + ':' + String(recSecs % 60).padStart(2, '0')
      if (recSecs >= 180) stopRecord()
    }, 1000)

    animateWaveform(true)
    toast('[REC] Écoute en cours...', 'info')
  } catch (e) {
    APP.isRecording = false
    toast('Erreur démarrage micro: ' + e.message, 'err')
    $('btn-reset-audio')?.classList.add('show')
  }
}

export function stopRecord() {
  APP.isRecording = false
  try { APP.recognition?.stop() } catch {}
  stopRecordUI()
}

function stopRecordUI() {
  clearInterval(recInterval)
  $('rec-outer').classList.remove('rec-live')
  $('rec-icon-mic').style.display  = ''
  $('rec-icon-stop').style.display = 'none'
  $('rec-status').textContent      = 'Enregistrement terminé'
  $('rec-status').style.color      = ''
  $('rec-hint').textContent        = 'Vérifie et corrige le texte si besoin'
  animateWaveform(false)
}

// Expose pour le bouton "Analyser" dans le HTML
export function analyzeFromVoice() {
  analyzeText($('transcript-ta').value)
}
export function analyzeFromText() {
  analyzeText($('text-ta').value)
}
