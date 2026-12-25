import { dummyHitzoneCenter, type DummyHitzone } from './dummyMascot'
import type { Hitzone } from './moveVisualMapper'
import { dropShadowMetrics, STAGE_METER_PX } from './stagePhysics'
import type { VfxStyle } from './stageVfx'

export function drawStageFloor(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  groundY: number,
  originX: number,
  facing: number,
  meterPx = STAGE_METER_PX,
) {
  const vanishX = width * 0.5
  const vanishY = groundY - Math.max(36, height * 0.16)
  ctx.strokeStyle = 'rgba(90, 110, 140, 0.22)'
  ctx.lineWidth = 1
  for (let i = -8; i <= 8; i += 1) {
    ctx.beginPath()
    ctx.moveTo(vanishX, vanishY)
    ctx.lineTo(vanishX + i * (width / 8), height)
    ctx.stroke()
  }
  for (let i = 0; i < 6; i += 1) {
    const y = groundY + i * ((height - groundY) / 5)
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }

  ctx.fillStyle = 'rgba(61, 220, 151, 0.08)'
  ctx.fillRect(0, groundY - 1, width, 2)

  ctx.font = '10px sans-serif'
  ctx.textAlign = 'center'
  const maxMeters = Math.ceil(width / meterPx) + 1
  for (let meter = -maxMeters; meter <= maxMeters; meter += 1) {
    const x = originX + facing * meter * meterPx
    if (x < 6 || x > width - 6) continue
    ctx.fillStyle = meter === 0 ? 'rgba(248, 250, 252, 0.92)' : 'rgba(186, 198, 214, 0.8)'
    ctx.fillRect(x, groundY + 1, meter === 0 ? 2 : 1.5, meter % 2 === 0 ? 11 : 7)
    ctx.fillStyle = meter === 0 ? 'rgba(248, 250, 252, 0.9)' : 'rgba(203, 213, 225, 0.82)'
    ctx.fillText(meter === 0 ? '0m' : `${Math.abs(meter)}m`, x, Math.min(height - 4, groundY + 22))
  }
  ctx.textAlign = 'start'
}

export function drawDropShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  height: number,
  scale: number,
) {
  const metrics = dropShadowMetrics(height)
  const grounded = height <= 0.5
  const rx = Math.max(22, metrics.rx * (scale / 1.45) * (grounded ? 1.28 : 1))
  const ry = Math.max(3.4, metrics.ry * (scale / 3.4) * (grounded ? 0.62 : 1))
  ctx.fillStyle = `rgba(0,0,0,${metrics.alpha})`
  ctx.beginPath()
  ctx.ellipse(x, groundY + ry * 0.15, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}

const HITZONE_COLOR: Record<Hitzone, string> = {
  high: '#F87171',
  mid: '#FBBF24',
  low: '#38BDF8',
  throw: '#C084FC',
}

export function drawHitzoneFlash(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  dummyLift: number,
  dummyHeight: number,
  zone: Hitzone,
  quiet: boolean,
) {
  const color = HITZONE_COLOR[zone]
  const center = dummyHeight * dummyHitzoneCenter(zone as DummyHitzone)
  const bandH = Math.max(8, dummyHeight * (zone === 'throw' ? 0.12 : 0.05))
  const bandW = Math.max(36, dummyHeight * 0.28)
  const top = -center - bandH / 2
  ctx.save()
  ctx.translate(x, groundY - dummyLift)
  ctx.globalAlpha = quiet ? 0.7 : 0.92
  ctx.fillStyle = color
  ctx.globalAlpha = quiet ? 0.28 : 0.38
  ctx.fillRect(-bandW / 2, top, bandW, bandH)
  ctx.globalAlpha = quiet ? 0.75 : 0.95
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(1.6, dummyHeight * 0.008)
  ctx.strokeRect(-bandW / 2, top, bandW, bandH)
  ctx.fillStyle = '#F8FAFC'
  ctx.font = `${Math.max(9, Math.round(dummyHeight * 0.055))}px sans-serif`
  ctx.textAlign = 'center'
  ctx.fillText(zone.toUpperCase(), 0, top - 4)
  ctx.restore()
}

export function drawHitspark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  style: VfxStyle,
  life: number,
  maxLife: number,
) {
  const t = Math.max(0, life / Math.max(1, maxLife))
  ctx.save()
  ctx.translate(x, y)
  if (style === 'cel_slash') {
    ctx.strokeStyle = `rgba(255,255,255,${0.35 + t * 0.55})`
    ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.arc(0, 0, 16 + (1 - t) * 10, -1.1, 0.7)
    ctx.stroke()
    ctx.strokeStyle = `rgba(125, 211, 252,${0.4 + t * 0.4})`
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(-18, 8)
    ctx.quadraticCurveTo(0, -16, 20, 6)
    ctx.stroke()
    ctx.fillStyle = `rgba(248, 250, 252,${0.55 * t})`
    ctx.beginPath()
    ctx.arc(0, 0, 7, 0, Math.PI * 2)
    ctx.fill()
  } else if (style === 'electric_burst') {
    ctx.strokeStyle = t > 0.5 ? '#F8FAFC' : '#F43F5E'
    ctx.lineWidth = 2
    for (let i = 0; i < 7; i += 1) {
      const a = (Math.PI * 2 * i) / 7
      ctx.beginPath()
      ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4)
      ctx.lineTo(Math.cos(a) * (14 + (1 - t) * 10), Math.sin(a) * (14 + (1 - t) * 10))
      ctx.stroke()
    }
    ctx.fillStyle = `rgba(56, 189, 248,${0.45 * t})`
    ctx.beginPath()
    ctx.arc(0, 0, 10, 0, Math.PI * 2)
    ctx.fill()
  } else if (style === 'ink_paint') {
    ctx.fillStyle = `rgba(244, 63, 94,${0.55 * t})`
    ctx.beginPath()
    ctx.ellipse(0, 0, 18 + (1 - t) * 8, 10, -0.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = `rgba(251, 191, 36,${0.7 * t})`
    ctx.beginPath()
    ctx.arc(-4, -2, 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = `rgba(15, 23, 42,${0.7 * t})`
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-16, 6)
    ctx.quadraticCurveTo(2, -14, 18, 4)
    ctx.stroke()
  } else {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 22)
    g.addColorStop(0, `rgba(255,255,255,${0.9 * t})`)
    g.addColorStop(1, 'rgba(148, 163, 184, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, 22, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function drawRosePetals(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  remaining: number,
) {
  if (remaining <= 0) return
  ctx.save()
  for (let i = 0; i < remaining; i += 1) {
    const a = (Math.PI * 2 * i) / 24 + remaining * 0.08
    const r = 10 + (24 - remaining) * 1.1 + (i % 3) * 2
    const px = x + Math.cos(a) * r
    const py = y + Math.sin(a) * r * 0.7 - (24 - remaining) * 0.5
    ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 113, 133, 0.9)' : 'rgba(253, 164, 175, 0.85)'
    ctx.beginPath()
    ctx.ellipse(px, py, 3.2, 1.8, a, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function drawSlashTrail(
  ctx: CanvasRenderingContext2D,
  color: string,
  style: VfxStyle,
) {
  ctx.beginPath()
  ctx.arc(0, 0, 28, -0.9, 0.55)
  if (style === 'cel_slash') {
    ctx.strokeStyle = color
    ctx.lineWidth = 3.6
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'
    ctx.lineWidth = 1.3
    ctx.stroke()
  } else if (style === 'ink_paint') {
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)'
    ctx.lineWidth = 5
    ctx.stroke()
  } else if (style === 'electric_burst') {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)'
    ctx.lineWidth = 2.4
    ctx.stroke()
  } else {
    ctx.strokeStyle = color
    ctx.lineWidth = 3
    ctx.stroke()
  }
}
