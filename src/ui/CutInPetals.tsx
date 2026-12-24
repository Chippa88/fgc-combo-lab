import { useEffect, useRef } from 'react'

const PETAL_CAP = 24

interface Petal {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  spin: number
  size: number
  hue: 0 | 1
}

function seedPetal(width: number, height: number, index: number): Petal {
  return {
    x: ((index * 47) % Math.max(1, width)),
    y: ((index * 29) % Math.max(1, height)),
    vx: 0.35 + (index % 5) * 0.12,
    vy: 0.55 + (index % 4) * 0.1,
    rot: index * 0.4,
    spin: 0.04 + (index % 3) * 0.01,
    size: 5 + (index % 4),
    hue: (index % 2) as 0 | 1,
  }
}

export function CutInPetals({ active, opacity }: { active: boolean; opacity: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const petalsRef = useRef<Petal[]>([])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !active) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    const resize = () => {
      const parent = canvas.parentElement
      const w = parent?.clientWidth ?? 320
      const h = parent?.clientHeight ?? 180
      canvas.width = w
      canvas.height = h
      if (petalsRef.current.length !== PETAL_CAP) {
        petalsRef.current = Array.from({ length: PETAL_CAP }, (_, i) => seedPetal(w, h, i))
      }
    }
    resize()
    const draw = () => {
      const w = canvas.width
      const h = canvas.height
      ctx.clearRect(0, 0, w, h)
      ctx.globalAlpha = Math.max(0, Math.min(1, opacity))
      for (const petal of petalsRef.current) {
        petal.x += petal.vx + Math.sin(petal.rot) * 0.35
        petal.y += petal.vy
        petal.rot += petal.spin
        if (petal.y > h + 8) petal.y = -8
        if (petal.x > w + 8) petal.x = -8
        ctx.save()
        ctx.translate(petal.x, petal.y)
        ctx.rotate(petal.rot)
        ctx.fillStyle = petal.hue === 0 ? '#f472b6' : '#be123c'
        ctx.strokeStyle = '#1f1018'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(0, -petal.size)
        ctx.bezierCurveTo(petal.size, -petal.size * 0.2, petal.size * 0.6, petal.size, 0, petal.size * 0.7)
        ctx.bezierCurveTo(-petal.size * 0.6, petal.size, -petal.size, -petal.size * 0.2, 0, -petal.size)
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }
      raf = window.requestAnimationFrame(draw)
    }
    raf = window.requestAnimationFrame(draw)
    return () => window.cancelAnimationFrame(raf)
  }, [active, opacity])

  if (!active) return null
  return <canvas ref={canvasRef} className="super-cutin-petals hud-decorative-asset" aria-hidden="true" />
}
