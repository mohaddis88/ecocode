// components/EfficiencyScore.jsx - v2 radial gauge
// Amber/green/red color coding. Animated SVG arc.

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'

function scoreStyle(score) {
  if (score >= 70) return { stroke: '#27b67a', text: '#27b67a', label: 'Efficient',   bg: 'rgba(39,182,122,0.1)'  }
  if (score >= 40) return { stroke: '#f4a261', text: '#f4a261', label: 'Moderate',    bg: 'rgba(244,162,97,0.1)'  }
  return               { stroke: '#fa5246', text: '#fa5246', label: 'Inefficient', bg: 'rgba(250,82,70,0.1)'   }
}

export default function EfficiencyScore({ score = 0, animate = true }) {
  const [display, setDisplay] = useState(0)
  const animRef = useRef(null)

  useEffect(() => {
    if (!animate) { setDisplay(score); return }
    let s = 0
    const step = (score / 1500) * 16
    animRef.current = requestAnimationFrame(function tick() {
      s += step
      if (s >= score) { setDisplay(Math.round(score)); return }
      setDisplay(Math.floor(s))
      animRef.current = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(animRef.current)
  }, [score, animate])

  const style   = scoreStyle(score)
  const size    = 200
  const sw      = 12
  const radius  = (size - sw) / 2
  const circ    = 2 * Math.PI * radius
  const sweep   = 270
  const arcLen  = (circ * sweep) / 360
  const offset  = circ - (arcLen * display) / 100

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-[135deg]">
          {/* Track */}
          <circle cx={size/2} cy={size/2} r={radius} fill="none"
            stroke="#234d32" strokeWidth={sw}
            strokeDasharray={`${arcLen} ${circ - arcLen}`}
            strokeLinecap="round" />
          {/* Arc */}
          <motion.circle cx={size/2} cy={size/2} r={radius} fill="none"
            stroke={style.stroke} strokeWidth={sw}
            strokeDasharray={`${arcLen} ${circ - arcLen}`}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 8px ${style.stroke}60)` }}
            initial={{ strokeDashoffset: arcLen }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.5, ease: 'easeOut' }} />
        </svg>
        {/* Center */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-5xl font-bold" style={{ color: style.text }}>
            {display}
          </span>
          <span className="font-mono text-xs mt-1" style={{ color: '#4d7a60' }}>/ 100</span>
          <span className="font-display text-xs font-semibold mt-2 px-3 py-1 rounded-full"
            style={{ color: style.text, background: style.bg, border: `1px solid ${style.stroke}40` }}>
            {style.label}
          </span>
        </div>
      </div>
      
    </div>
  )
}
