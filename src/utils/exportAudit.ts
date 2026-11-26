import type { AuditRecord } from '../types/pinlab'
import { formatClockCompact } from './pinSecurity'

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function buildAuditMarkdownReport(
  records: AuditRecord[],
  lang: 'uz' | 'en'
): string {
  const title =
    lang === 'uz'
      ? '# PinLab — Xavfsizlik va Kombinatorika Audit Hisoboti'
      : '# PinLab — Security & Combinatorics Audit Report'

  const generatedAt = new Date().toISOString()
  const units =
    lang === 'uz'
      ? { sec: 'son', min: 'daq', hr: 'soat', day: 'kun', yr: 'yil' }
      : { sec: 's', min: 'm', hr: 'h', day: 'd', yr: 'y' }

  const lines = [
    title,
    `Generated: ${generatedAt}`,
    `Total Recorded Runs: ${records.length}`,
    '',
    '| Time | Mode | Target | Keyspace | Strategy | Speed | Outcome | Attempts | Real Time | Phone Lockout |',
    '|---|---|---|---|---|---|---|---:|---:|---:|',
  ]

  for (const r of records) {
    lines.push(
      `| ${r.timestamp} | ${r.mode.toUpperCase()} | ${r.targetLabel} | ${r.keyspace.toLocaleString()} | ${r.strategy} | ${r.speedMode} | ${r.outcome} | ${r.attempts.toLocaleString()} | ${r.elapsedMs.toFixed(1)} ms | ${r.simulatedLockoutSec > 0 ? formatClockCompact(r.simulatedLockoutSec, units) : '—'} |`
    )
  }

  return lines.join('\n')
}

export function downloadComparisonPngCard(params: {
  title: string
  subtitle: string
  labelA: string
  labelB: string
  keyspaceA: number
  keyspaceB: number
  attemptsA: number
  attemptsB: number
  enclaveA: string
  enclaveB: string
  ratioText: string
}) {
  const width = 1200
  const height = 620
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Studio background
  ctx.fillStyle = '#EAECEF'
  ctx.fillRect(0, 0, width, height)

  // Rounded studio card
  const drawRoundRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string,
    stroke?: string
  ) => {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fillStyle = fill
    ctx.fill()
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }

  drawRoundRect(36, 36, width - 72, height - 72, 32, '#FFFFFF', '#E2E4E9')

  // Header
  ctx.fillStyle = '#141416'
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText(params.title, 76, 102)

  ctx.fillStyle = '#6E6E73'
  ctx.font = '400 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText(params.subtitle, 76, 134)

  // Ratio pill
  drawRoundRect(width - 380, 70, 304, 48, 24, '#141416')
  ctx.fillStyle = '#FFFFFF'
  ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(params.ratioText, width - 228, 100)
  ctx.textAlign = 'left'

  // Variant A Card (Light)
  drawRoundRect(76, 176, 504, 340, 24, '#F5F6F8', '#E5E7EB')
  ctx.fillStyle = '#6E6E73'
  ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText('VARIANT A', 108, 220)
  ctx.fillStyle = '#141416'
  ctx.font = '700 30px ui-monospace, Consolas, monospace'
  ctx.fillText(params.labelA, 108, 265)

  ctx.fillStyle = '#6E6E73'
  ctx.font = '500 16px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText(`Keyspace: ${params.keyspaceA.toLocaleString()}`, 108, 330)
  ctx.fillText(`Attempts: ${params.attemptsA.toLocaleString()}`, 108, 370)
  ctx.fillStyle = '#141416'
  ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText(`Enclave (80ms): ${params.enclaveA}`, 108, 440)

  // Variant B Card (Obsidian)
  drawRoundRect(620, 176, 504, 340, 24, '#141519')
  ctx.fillStyle = '#94A3B8'
  ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText('VARIANT B', 652, 220)
  ctx.fillStyle = '#FFFFFF'
  ctx.font = '700 30px ui-monospace, Consolas, monospace'
  ctx.fillText(params.labelB, 652, 265)

  ctx.fillStyle = '#CBD5E1'
  ctx.font = '500 16px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText(`Keyspace: ${params.keyspaceB.toLocaleString()}`, 652, 330)
  ctx.fillText(`Attempts: ${params.attemptsB.toLocaleString()}`, 652, 370)
  ctx.fillStyle = '#34D399'
  ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText(`Enclave (80ms): ${params.enclaveB}`, 652, 440)

  // Footer
  ctx.fillStyle = '#8E8E93'
  ctx.font = '400 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  ctx.fillText(`PinLab Local Security Audit · ${new Date().toLocaleString()}`, 76, 554)

  const link = document.createElement('a')
  link.download = `pinlab-audit-${Date.now()}.png`
  link.href = canvas.toDataURL('image/png')
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
