// ─────────────────────────────────────────────
//  pdf.js — Export PDF + partage rapport
// ─────────────────────────────────────────────
import { APP, DB } from './db.js'
import { goTo } from './nav.js'
import { toast } from './ui.js'
import { resetPhotos } from './photos.js'

const $ = id => document.getElementById(id)

export async function exportPDF() {
  const r = APP.currentReport
  if (!r) { toast('Aucun rapport', 'err'); return }

  try {
    const { jsPDF } = window.jspdf
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const W = 210, M = 20, cw = W - 2 * M

    // ── Fond ──
    doc.setFillColor(6, 6, 14)
    doc.rect(0, 0, 210, 297, 'F')

    // ── Header ──
    doc.setFillColor(212, 255, 0)
    doc.rect(0, 0, 210, 18, 'F')
    doc.setTextColor(0, 0, 0)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(14)
    doc.text('CONVOYAI', M, 12)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.text('RAPPORT DE MISSION', W - M, 12, { align: 'right' })

    let y = 30

    // ── Route ──
    doc.setTextColor(242, 242, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(22)
    doc.text(`${r.depart || '?'}  →  ${r.arrivee || '?'}`, M, y)
    y += 8

    // ── Badge statut ──
    const sc = r.statut === 'Livré' ? [0, 229, 160] : r.statut === 'Problème' ? [255, 45, 85] : [255, 149, 0]
    doc.setFillColor(...sc)
    doc.roundedRect(M, y, 28, 6, 1, 1, 'F')
    doc.setTextColor(0, 0, 0)
    doc.setFontSize(7)
    doc.setFont('helvetica', 'bold')
    doc.text(r.statut || '?', M + 2, y + 4)

    doc.setTextColor(112, 112, 160)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    const dateStr = new Date(r.ts).toLocaleDateString('fr-FR', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    })
    doc.text(dateStr, M + 35, y + 4)
    y += 14

    // ── Séparateur lime ──
    doc.setDrawColor(212, 255, 0)
    doc.setLineWidth(0.3)
    doc.line(M, y, W - M, y)
    y += 8

    // ── Grille infos ──
    const fields = [
      ['VÉHICULE',        r.vehicule || '—'],
      ['HEURE LIVRAISON', r.heure || '—'],
      ['ÉTAT',            `${r.etat} — ${r.etat_detail || ''}`],
      ['DISTANCE EST.',   `${r.distance_km}km`],
    ]
    const colW = cw / 2
    fields.forEach((f, i) => {
      const col = i % 2
      const row = Math.floor(i / 2)
      const x  = M + col * colW
      const fy = y + row * 18
      doc.setFillColor(15, 15, 28)
      doc.rect(x, fy - 4, colW - 4, 14, 'F')
      doc.setTextColor(112, 112, 160)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      doc.text(f[0], x + 4, fy + 1)
      doc.setTextColor(242, 242, 255)
      doc.setFontSize(10)
      doc.text(f[1].slice(0, 35), x + 4, fy + 7)
    })
    y += 42

    // ── Observations ──
    if (r.observations && r.observations !== 'RAS') {
      doc.setFillColor(15, 15, 28)
      doc.rect(M, y - 4, cw, 16, 'F')
      doc.setTextColor(112, 112, 160)
      doc.setFontSize(8)
      doc.text('OBSERVATIONS', M + 4, y + 1)
      doc.setTextColor(242, 242, 255)
      doc.setFontSize(10)
      doc.text(r.observations.slice(0, 80), M + 4, y + 7)
      y += 22
    }

    // ── Séparateur ──
    doc.setDrawColor(30, 30, 50)
    doc.setLineWidth(0.3)
    doc.line(M, y, W - M, y)
    y += 8

    // ── Résumé ──
    doc.setTextColor(212, 255, 0)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.text('RÉSUMÉ PROFESSIONNEL', M, y)
    y += 6
    doc.setTextColor(242, 242, 255)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    const resumeLines = doc.splitTextToSize(r.resume || '', cw)
    doc.text(resumeLines, M, y)
    y += resumeLines.length * 5 + 8

    // ── Photos ──
    const validPhotos = (r.photos || []).filter(Boolean)
    if (validPhotos.length > 0) {
      doc.setTextColor(212, 255, 0)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9)
      doc.text('PHOTOS JUSTIFICATIVES', M, y)
      y += 10

      const imgW = (cw - 10) / 2
      const imgH = imgW * 0.75
      for (let i = 0; i < Math.min(validPhotos.length, 4); i++) {
        try {
          const x = M + (i % 2) * (imgW + 10)
          if (i > 0 && i % 2 === 0) y += imgH + 10
          doc.addImage(validPhotos[i], 'JPEG', x, y, imgW, imgH)
        } catch (e) { console.error('Error adding image', e) }
      }
      y += imgH + 10
    }

    // ── Message client ──
    doc.setFillColor(15, 15, 28)
    doc.rect(M, y - 2, cw, 22, 'F')
    doc.setFillColor(212, 255, 0)
    doc.rect(M, y - 2, 2, 22, 'F')
    doc.setTextColor(112, 112, 160)
    doc.setFontSize(8)
    doc.text('MESSAGE CLIENT', M + 6, y + 3)
    const clientMsg = `Bonjour, votre ${r.vehicule || 'véhicule'} a bien été livré à ${r.arrivee} à ${r.heure}${r.etat === 'RAS' ? ' en parfait état' : ' — ' + r.etat_detail}.`
    const msgLines = doc.splitTextToSize(clientMsg, cw - 12)
    doc.setTextColor(242, 242, 255)
    doc.setFontSize(10)
    doc.text(msgLines, M + 6, y + 9)
    y += 28

    // ── Options retour ──
    if (r.retour?.options?.length) {
      doc.setDrawColor(30, 30, 50)
      doc.line(M, y, W - M, y)
      y += 8
      doc.setTextColor(212, 255, 0)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9)
      doc.text(`OPTIONS DE RETOUR — ${r.retour.depart} → ${r.retour.destination}`, M, y)
      y += 7

      r.retour.options.forEach(o => {
        if (o.best) {
          doc.setFillColor(20, 20, 10)
          doc.rect(M, y - 3, cw, 10, 'F')
        }
        doc.setTextColor(o.best ? 212 : 180, o.best ? 255 : 180, o.best ? 0 : 180)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(10)
        doc.text(o.type + (o.best ? ' ★' : ''), M + 2, y + 3)
        doc.setTextColor(112, 112, 160)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(9)
        doc.text(`${o.detail} · ${o.duree}`, M + 55, y + 3)
        doc.setTextColor(o.best ? 212 : 242, o.best ? 255 : 242, o.best ? 0 : 255)
        doc.setFont('helvetica', 'bold')
        doc.text(o.prix, W - M, y + 3, { align: 'right' })
        y += 10
      })
    }

    // ── Footer ──
    doc.setFillColor(15, 15, 28)
    doc.rect(0, 285, 210, 12, 'F')
    doc.setTextColor(53, 53, 79)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.text(`Généré par ConvoyAI · ${new Date().toLocaleString('fr-FR')}`, M, 292)
    doc.text(r.id || '', W - M, 292, { align: 'right' })

    const fname = `convoyai_${(r.depart || 'DEP').replace(/\s/g, '')}_${(r.arrivee || 'ARR').replace(/\s/g, '')}_${new Date(r.ts).toLocaleDateString('fr-FR').replace(/\//g, '-')}.pdf`
    doc.save(fname)
    toast('PDF généré ✓', 'info')

  } catch (e) {
    console.error(e)
    toast('Erreur PDF: ' + e.message, 'err')
  }
}

export async function shareReport() {
  const r = APP.currentReport
  if (!r) return
  const txt = `RAPPORT CONVOYAI\n${r.depart} → ${r.arrivee}\n${r.vehicule}\n${r.statut} · ${r.etat}\n${r.heure}\n${r.resume}`
  try {
    if (navigator.share) await navigator.share({ title: 'Rapport ConvoyAI', text: txt })
    else {
      await navigator.clipboard.writeText(txt)
      toast('Rapport copié ✓', 'info')
    }
  } catch {}
}

export function saveReport() {
  if (APP.currentReport) {
    const ref = $('ref-input')?.value?.trim()
    if (ref) APP.currentReport.ref_mission = ref
    APP.currentReport.photos = APP.photos.filter(Boolean)
    DB.push(APP.currentReport)
    toast('Mission sauvegardée ✓', 'info')
    APP.currentReport = null
    resetPhotos()
  }
  goTo('home')
}
