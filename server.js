// ═══════════════════════════════════════════════════════
//   ConvoyAI v4 — Serveur Node.js
//   Dev  : npm run dev  (Vite HMR sur :3000, API sur :3001)
//   Prod : npm run build && npm start (tout sur :3001)
// ═══════════════════════════════════════════════════════

import express from 'express'
import { createServer } from 'http'
import path from 'path'
import { fileURLToPath } from 'url'
import Anthropic from '@anthropic-ai/sdk'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 3001

app.use(express.json({ limit: '2mb' }))

// ── Fichiers statiques (dist/ en prod) ─────────────────
app.use(express.static(path.join(__dirname, 'dist')))

// ── Anthropic client ────────────────────────────────────
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

// ── POST /api/ai ────────────────────────────────────────
app.post('/api/ai', async (req, res) => {
  try {
    const { model, max_tokens, system, messages } = req.body
    const response = await anthropic.messages.create({
      model: model || 'claude-sonnet-4-5',
      max_tokens: max_tokens || 2500,
      system,
      messages
    })
    res.json(response)
  } catch (err) {
    console.error('[AI]', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ── GET /api/transport ──────────────────────────────────
app.get('/api/transport', async (req, res) => {
  const { from, to } = req.query
  if (!from || !to) return res.status(400).json({ error: 'from/to requis' })

  try {
    const prompt = `Tu es un expert transport France. 
Génère des options de retour réalistes depuis "${from}" vers "${to}".
Réponds UNIQUEMENT avec un JSON valide :
{
  "options": [
    { "type": "Train SNCF", "detail": "TGV direct", "duree": "2h15", "prix": "42", "url": "https://www.sncf-connect.com", "best": true, "realTime": false },
    { "type": "BlaBlaCar", "detail": "Covoiturage", "duree": "3h30", "prix": "18", "url": "https://www.blablacar.fr", "best": false, "realTime": false },
    { "type": "FlixBus", "detail": "Bus direct", "duree": "4h00", "prix": "9", "url": "https://www.flixbus.fr", "best": false, "realTime": false }
  ]
}`
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 600,
      messages: [{ role: 'user', content: prompt }]
    })

    let txt = response.content?.[0]?.text || ''
    txt = txt.replace(/```json|```/g, '').trim()
    const m = txt.match(/\{[\s\S]*\}/)
    if (!m) throw new Error('JSON invalide')
    const data = JSON.parse(m[0])

    // Ajouter les URLs SNCF/BlaBlaCar réelles
    data.options = data.options.map(o => {
      const f = encodeURIComponent(from), t = encodeURIComponent(to)
      if (o.type.toLowerCase().includes('train') || o.type.toLowerCase().includes('sncf'))
        o.url = `https://www.sncf-connect.com/app/trips/search?originLabel=${f}&destinationLabel=${t}`
      if (o.type.toLowerCase().includes('blabla'))
        o.url = `https://www.blablacar.fr/search?fn=${f}&tn=${t}`
      if (o.type.toLowerCase().includes('flix'))
        o.url = `https://www.flixbus.fr/bus/${f.toLowerCase()}-${t.toLowerCase()}`
      o.prix = o.prix ? o.prix + '€' : 'dès 5€'
      return o
    })

    res.json(data)
  } catch (err) {
    console.error('[Transport]', err.message)
    // Fallback statique
    const f = encodeURIComponent(from), t = encodeURIComponent(to)
    res.json({
      options: [
        { type: 'Train SNCF', detail: 'TGV ou TER', duree: '~', prix: 'dès 15€', url: `https://www.sncf-connect.com/app/trips/search?originLabel=${f}&destinationLabel=${t}`, best: true, realTime: false },
        { type: 'BlaBlaCar', detail: 'Covoiturage', duree: '~', prix: 'dès 8€', url: `https://www.blablacar.fr/search?fn=${f}&tn=${t}`, best: false, realTime: false },
        { type: 'FlixBus', detail: 'Bus longue distance', duree: '~', prix: 'dès 5€', url: `https://www.flixbus.fr`, best: false, realTime: false }
      ]
    })
  }
})

// ── SPA fallback ────────────────────────────────────────
app.get(/^(?!\/api).+/, (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'))
})

createServer(app).listen(PORT, () => {
  console.log(`\n🚗 ConvoyAI v4`)
  console.log(`   Prod  → http://localhost:${PORT}`)
  console.log(`   Build → npm run build`)
  console.log(`   Dev   → npm run dev\n`)
})
