// components/AirPollutionScene.jsx - v2
// Canvas city skyline. Smog density = CO2 level.
// HappyHues #5 palette. Amber clean sky, orange/red polluted.

import { useEffect, useRef } from 'react'

const LEVELS = {
  clean:    { smog: 0.03, count: 10,  r:39,  g:182, b:122, label:'Clean Air',  color:'#27b67a' },
  light:    { smog: 0.10, count: 28,  r:132, g:204, b:22,  label:'Light Haze', color:'#84cc16' },
  moderate: { smog: 0.24, count: 55,  r:244, g:162, b:97,  label:'Moderate',   color:'#f4a261' },
  heavy:    { smog: 0.42, count: 80,  r:250, g:174, b:43,  label:'Heavy Smog', color:'#faae2b' },
  critical: { smog: 0.62, count:110,  r:250, g:82,  b:70,  label:'Critical',   color:'#fa5246' },
}

const BLDGS = [
  [0,58,180],[50,38,135],[82,52,215],[128,34,155],[158,68,275],
  [222,44,190],[265,58,238],[320,38,148],[354,78,295],[428,48,198],
  [473,64,255],[534,36,168],[568,54,218],[618,42,178],[658,68,248],
  [724,38,138],[758,58,198],[812,48,288],[856,44,158],[896,54,208],
]

export default function AirPollutionScene({ pollutionLevel = 'clean', co2Grams = 0 }) {
  const canvasRef = useRef(null)
  const levelRef  = useRef(pollutionLevel)
  levelRef.current = pollutionLevel

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx    = canvas.getContext('2d')

    // Pre-bake window seeds
    const winSeeds = BLDGS.map(([,w,h]) => {
      const cols = Math.floor(w / 12)
      const rows = Math.floor((h * 0.65) / 18)
      const seeds = []
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
          seeds.push({ r, c, lit: Math.random() > 0.35, br: Math.random() * 0.35 + 0.05 })
      return seeds
    })

    // Particles
    const particles = Array.from({ length: 130 }, () => ({
      x: Math.random() * 1200, y: Math.random() * 800,
      r: Math.random() * 3 + 0.8,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -Math.random() * 0.5 - 0.08,
      alpha: Math.random() * 0.5 + 0.15,
    }))

    let currentSmog = 0.03
    let animId

    const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight }
    resize()
    window.addEventListener('resize', resize)

    const draw = () => {
      const W = canvas.width, H = canvas.height
      const cfg = LEVELS[levelRef.current] || LEVELS.clean
      currentSmog += (cfg.smog - currentSmog) * 0.025

      ctx.clearRect(0, 0, W, H)

      // Sky
      const sky = ctx.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, '#0b1a14')
      sky.addColorStop(1, `rgba(${cfg.r},${cfg.g},${cfg.b},${currentSmog * 0.3})`)
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H)

      // Smog layer
      const smog = ctx.createLinearGradient(0, H * 0.1, 0, H * 0.85)
      smog.addColorStop(0, `rgba(${cfg.r},${cfg.g},${cfg.b},0)`)
      smog.addColorStop(0.5, `rgba(${cfg.r},${cfg.g},${cfg.b},${currentSmog})`)
      smog.addColorStop(1, `rgba(${cfg.r},${cfg.g},${cfg.b},${currentSmog * 0.5})`)
      ctx.fillStyle = smog; ctx.fillRect(0, 0, W, H)

      // Particles
      const active = Math.floor((cfg.count / 110) * particles.length)
      for (let i = 0; i < active; i++) {
        const p = particles[i]
        ctx.beginPath()
        ctx.arc(p.x / 1200 * W, p.y / 800 * H, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${cfg.r},${cfg.g},${cfg.b},${p.alpha * Math.min(1, currentSmog * 3.5)})`
        ctx.fill()
        p.x += p.vx; p.y += p.vy
        if (p.y < -10) { p.y = 810; p.x = Math.random() * 1200 }
        if (p.x < -10) p.x = 1210
        if (p.x > 1210) p.x = -10
      }

      // Buildings
      BLDGS.forEach(([bx, bw, bh], bi) => {
        const x  = (bx / 1000) * W
        const w  = (bw / 1000) * W
        const h  = (bh / 300)  * H * 0.68
        const y  = H - h

        ctx.fillStyle = '#112318'
        ctx.fillRect(x, y, w, h)
        ctx.strokeStyle = `rgba(39,182,122,${0.1 + currentSmog * 0.08})`
        ctx.lineWidth = 0.7
        ctx.strokeRect(x, y, w, h)

        winSeeds[bi].forEach(({ r, c, lit, br }) => {
          if (!lit) return
          const wx = x + c * 12 * (w / bw) + 3 * (w / bw)
          const wy = y + r * 18 * (h / (bh * 0.65)) + 4 * (h / (bh * 0.65))
          const ww = Math.max(2, 6 * (w / bw))
          const wh = Math.max(3, 9 * (h / (bh * 0.65)))
          // Tint windows with smog color at high pollution
          const mix = currentSmog > 0.2 ? cfg : { r: 39, g: 182, b: 122 }
          ctx.fillStyle = `rgba(${mix.r},${mix.g},${mix.b},${br})`
          ctx.fillRect(wx, wy, ww, wh)
        })
      })

      // Ground glow
      const ground = ctx.createLinearGradient(0, H * 0.82, 0, H)
      ground.addColorStop(0, 'rgba(39,182,122,0)')
      ground.addColorStop(1, 'rgba(39,182,122,0.06)')
      ctx.fillStyle = ground; ctx.fillRect(0, H * 0.82, W, H * 0.18)

      animId = requestAnimationFrame(draw)
    }
    draw()
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize) }
  }, [])

  const cfg = LEVELS[pollutionLevel] || LEVELS.clean

  return (
    <div className="relative w-full rounded-2xl overflow-hidden"
      style={{ height: 280, border: '1px solid #234d32' }}>
      <canvas ref={canvasRef} className="w-full h-full" aria-label="Air quality visualization" />

      {/* Level badge */}
      <div className="absolute top-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-lg"
        style={{ background: 'rgba(23,46,31,0.85)', backdropFilter:'blur(8px)', border:`1px solid ${cfg.color}30` }}>
        <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: cfg.color }} />
        <span className="font-mono text-xs font-bold" style={{ color: cfg.color }}>{cfg.label}</span>
      </div>

      {/* CO2 value */}
      <div className="absolute top-3 right-3 px-3 py-1.5 rounded-lg"
        style={{ background: 'rgba(23,46,31,0.85)', backdropFilter:'blur(8px)', border:'1px solid #234d32' }}>
        <span className="font-mono text-xs" style={{ color: '#4d7a60' }}>CO2 </span>
        <span className="font-mono text-xs font-bold" style={{ color: cfg.color }}>
          {co2Grams < 0.001 ? '<0.001' : co2Grams.toFixed(6)}g
        </span>
      </div>

      {/* Bottom bar */}
      <div className="absolute bottom-0 left-0 right-0 flex justify-between items-center px-4 py-1.5"
        style={{ background: 'rgba(11,26,20,0.75)', borderTop:'1px solid #234d32' }}>
        <span className="font-mono text-xs" style={{ color: '#4d7a60' }}>Air Quality Visualization</span>
      </div>
    </div>
  )
}
