// utils/pdfExport.js - EcoCode v2 PDF Generator
// Professional Light Theme with rounded UI elements to match the web app.

import jsPDF from 'jspdf'

// - Safe text - strip non-ASCII ------------------------------------
const safe = (str='') => String(str)
  .replace(/[^\x00-\x7F]/g, '')
  .replace(/CO[₂2]/g, 'CO2')
  .replace(/gCO[₂2]/g, 'gCO2')
  .replace(/\t/g, '    ') // Convert tabs to spaces to preserve indentation
  .replace(/\r/g, '')
  .trim()

// - Professional Light Theme Colors --------------------------------
const BG        = [255, 255, 255]
const SURFACE   = [249, 251, 250]
const BORDER    = [226, 232, 228]
const TEXT_MAIN = [17,  35,  24]  // Dark greenish-black
const TEXT_MUTE = [100, 115, 105]
const AMBER     = [245, 158, 11]
const GREEN     = [16,  185, 129]
const RED       = [239, 68,  68]
const ORANGE    = [249, 115, 22]

const W = 210
const M = 15
const COL = W - M * 2

// - Drawing Helpers ------------------------------------------------
function roundedBox(doc, x, y, w, h, radius, bgCol, borderCol=null) {
  doc.setFillColor(...bgCol)
  doc.roundedRect(x, y, w, h, radius, radius, 'F')
  if (borderCol) {
    doc.setDrawColor(...borderCol)
    doc.setLineWidth(0.3)
    doc.roundedRect(x, y, w, h, radius, radius, 'S')
  }
}
function txt(doc, text, x, y, size, color, style='normal', align='left', font='helvetica') {
  doc.setFontSize(size)
  doc.setFont(font, style)
  doc.setTextColor(...color)
  doc.text(safe(text), x, y, { align })
}
function rule(doc, x, y, w, color, lw=0.3) {
  doc.setDrawColor(...color)
  doc.setLineWidth(lw)
  doc.line(x, y, x+w, y)
}
function severityColor(sev) {
  if(sev==='high')   return RED
  if(sev==='medium') return ORANGE
  return GREEN
}

// - Main PDF Generation --------------------------------------------
export function generatePDF(report, reportId) {
  if (!report) throw new Error('No report data to export.')
  const doc = new jsPDF({ orientation:'portrait', unit:'mm', format:'a4' })
  let y = 0

  // --- HEADER ---
  // Brand Logo: 14x14 box with radius 
  roundedBox(doc, M, M, 14, 14, 6, AMBER) 
  // Text color updated to TEXT_MAIN
  txt(doc, 'EC', M+7, M+9.5, 16, [0, 71, 65], 'bold', 'center')

  // Title
  txt(doc, 'EcoCode', M+19, M+9.5, 16, TEXT_MAIN, 'bold')
  txt(doc, 'Green Software Health Report', M+19, M+14, 9, TEXT_MUTE)

  // Meta Info
  const dateStr = new Date().toLocaleString('en-MY')
  txt(doc, `ID: ${reportId||'N/A'}`, W-M, M+5, 8, TEXT_MUTE, 'normal', 'right')
  txt(doc, `Generated: ${dateStr}`, W-M, M+10, 8, TEXT_MUTE, 'normal', 'right')
  txt(doc, `Target Device: ${safe(report.device_type||'laptop')}`, W-M, M+15, 8, TEXT_MUTE, 'normal', 'right')

  rule(doc, M, M+22, COL, BORDER, 0.5)
  y = M + 30

  // --- SCORE & CARBON SUMMARY ---
  const score = Math.round(report.efficiency_score||0)
  const scoreCol = score>=70?GREEN:score>=40?ORANGE:RED
  const co2 = report.carbon?.co2_grams||0
  const co2str = co2<0.001?'<0.001':co2.toFixed(6)

  roundedBox(doc, M, y, 85, 36, 4, SURFACE, BORDER)
  txt(doc, 'EFFICIENCY SCORE', M+5, y+8, 8, TEXT_MUTE, 'bold')
  txt(doc, String(score), M+5, y+24, 32, scoreCol, 'bold')
  txt(doc, '/ 100', M+24, y+24, 12, TEXT_MUTE)
  
  const slabel = score>=70?'EFFICIENT':score>=40?'MODERATE':'INEFFICIENT'
  roundedBox(doc, M+5, y+27, 34, 6, 2, scoreCol)
  txt(doc, slabel, M+22, y+31.5, 7, [255,255,255], 'bold', 'center')

  roundedBox(doc, M+90, y, COL-90, 36, 4, SURFACE, BORDER)
  txt(doc, 'CARBON FOOTPRINT (PER RUN)', M+95, y+8, 8, TEXT_MUTE, 'bold')
  txt(doc, `${co2str} gCO2`, M+95, y+20, 16, AMBER, 'bold')
  txt(doc, `Car eq: ${(report.carbon?.car_km_equivalent||0).toFixed(6)} km`, M+95, y+27, 8, TEXT_MUTE)
  txt(doc, `Phone charges: ${(report.carbon?.phone_charges_equivalent||0).toFixed(4)}`, M+95, y+32, 8, TEXT_MUTE)

  y += 42

  const msg = score>=80?'Excellent. Code follows green coding principles with minimal energy waste.':
              score>=60?'Good. A few patterns found. Review recommendations below for quick wins.':
              score>=40?'Moderate inefficiency. Multiple patterns consuming unnecessary CPU and memory.':
              'High inefficiency. Significant patterns detected (common in AI-generated code).'
  roundedBox(doc, M, y, COL, 12, 3, [...scoreCol.map(c=>Math.round(c + (255-c)*0.9))], scoreCol)
  txt(doc, msg, M+5, y+8, 9, TEXT_MAIN)
  
  y += 20

  // --- RUNTIME METRICS ---
  txt(doc, 'RUNTIME METRICS', M, y, 11, TEXT_MAIN, 'bold')
  y += 6
  
  const metrics = [
    ['CPU Usage', `${(report.runtime?.cpu_percent||0).toFixed(1)}%`],
    ['Peak Memory', `${(report.runtime?.peak_memory_kb||0).toFixed(2)} KB`],
    ['Exec Time', `${(report.runtime?.execution_time_s||0).toFixed(3)} s`],
    ['Issues Found', `${report.patterns_found||0}`]
  ]

  const mWidth = (COL - 15) / 4
  metrics.forEach(([label, val], i) => {
    const mx = M + i * (mWidth + 5)
    roundedBox(doc, mx, y, mWidth, 18, 3, SURFACE, BORDER)
    txt(doc, label, mx+4, y+7, 7, TEXT_MUTE, 'bold')
    txt(doc, val, mx+4, y+14, 11, TEXT_MAIN, 'bold')
  })

  y += 28

  // --- RECOMMENDATIONS ---
  txt(doc, `RECOMMENDATIONS (${report.recommendations?.length||0})`, M, y, 11, TEXT_MAIN, 'bold')
  rule(doc, M, y+3, COL, BORDER, 0.5)
  y += 10

  if(!report.recommendations?.length) {
    roundedBox(doc, M, y, COL, 20, 4, SURFACE, BORDER)
    txt(doc, '🌿 Clean Code! No energy inefficiency patterns detected.', COL/2 + M, y+11.5, 10, GREEN, 'bold', 'center')
    y += 28
  } else {
    report.recommendations.forEach((rec, i) => {
      if(y > 240) { doc.addPage(); y = M }

      const sc = severityColor(rec.severity||'low')
      const lightSc = [...sc.map(c=>Math.round(c + (255-c)*0.92))]

      roundedBox(doc, M, y, COL, 9, 3, lightSc, sc)
      txt(doc, `${i+1}. ${safe(rec.pattern_name||'')}`, M+4, y+6, 9, TEXT_MAIN, 'bold')
      txt(doc, `Line ${rec.line_number||0}`, W-M-4, y+6, 8, TEXT_MUTE, 'bold', 'right')
      y += 13

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      const descLines = doc.splitTextToSize(safe(rec.description||''), COL-4)
      doc.setTextColor(...TEXT_MAIN)
      doc.text(descLines, M+2, y)
      y += (descLines.length * 4) + 4

      if(y > 230) { doc.addPage(); y = M }

      const half = COL/2 - 2
      const codeY = y

      roundedBox(doc, M, codeY, half, 6, 2, [254, 242, 242], [252, 165, 165])
      txt(doc, 'Original Code', M+3, codeY+4, 7, RED, 'bold')
      
      roundedBox(doc, M+half+4, codeY, half, 6, 2, [236, 253, 245], [110, 231, 183])
      txt(doc, 'Optimized Code', M+half+7, codeY+4, 7, GREEN, 'bold')
      
      y = codeY + 6
      doc.setFont('courier', 'normal')
      doc.setFontSize(8)
      
      const beforeLines = doc.splitTextToSize(safe(rec.inefficient_code||'').split('\n'), half-4)
      const afterLines  = doc.splitTextToSize(safe(rec.green_code||'').split('\n'), half-4)
      const maxH = Math.max(beforeLines.length, afterLines.length) * 3.8 + 6

      roundedBox(doc, M, y, half, maxH, 2, SURFACE, BORDER)
      doc.setTextColor(80, 80, 80)
      doc.text(beforeLines, M+2, y+5)

      roundedBox(doc, M+half+4, y, half, maxH, 2, SURFACE, BORDER)
      doc.setTextColor(40, 100, 60)
      doc.text(afterLines, M+half+6, y+5)

      y += maxH + 4
      txt(doc, `Estimated saving: ~${rec.estimated_saving_pct || 0}%`, M+2, y+3, 8, GREEN, 'bold', 'left', 'helvetica')
      y += 12
    })
  }

  const pages = doc.getNumberOfPages()
  for(let p=1; p<=pages; p++) {
    doc.setPage(p)
    rule(doc, M, 282, COL, BORDER, 0.5)
    txt(doc, 'EcoCode | FYP-2 | Alamin Mohaddis Hasan | SEGi University', M, 288, 7, TEXT_MUTE)
    txt(doc, `Page ${p} of ${pages}`, W-M, 288, 7, TEXT_MUTE, 'normal', 'right')
  }

  try {
    doc.save(`ecocode-report-${String(reportId || 'export').replace(/[^a-zA-Z0-9-]/g, '')}.pdf`)
  } catch (saveErr) {
    const pdfBlob = doc.output('blob')
    const url = URL.createObjectURL(pdfBlob)
    window.open(url, '_blank')
  }
}