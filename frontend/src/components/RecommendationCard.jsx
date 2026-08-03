// components/RecommendationCard.jsx
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const SEV = {
  high:   { label: 'HIGH',   color: '#fa5246', bg: 'rgba(250,82,70,0.08)',   bar: '#fa5246' },
  medium: { label: 'MEDIUM', color: '#f4a261', bg: 'rgba(244,162,97,0.08)',  bar: '#f4a261' },
  low:    { label: 'LOW',    color: '#27b67a', bg: 'rgba(39,182,122,0.08)', bar: '#27b67a' },
}

function CodeBlock({ code, label, labelColor }) {
  return (
    <div className="flex-1 min-w-0 rounded-xl overflow-hidden"
      style={{ border: `1px solid ${labelColor}25` }}>
      <div className="flex items-center gap-2 px-3 py-2"
        style={{ background: `${labelColor}12`, borderBottom: `1px solid ${labelColor}20` }}>
        <div className="w-2 h-2 rounded-full" style={{ background: labelColor }} />
        <span className="font-mono text-xs font-bold" style={{ color: labelColor }}>{label}</span>
      </div>
      <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap m-0"
        style={{ background: '#0b1a14', color: '#8db89e' }}>
        {code}
      </pre>
    </div>
  )
}

export default function RecommendationCard({ rec, index }) {
  const [open, setOpen] = useState(false)
  const sev = SEV[rec.severity] || SEV.low

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="rounded-xl overflow-hidden"
      style={{ background: '#112318', border: `1px solid ${sev.color}20` }}
    >
      {/* Left severity bar */}
      <div className="flex">
        <div className="w-1 shrink-0" style={{ background: sev.bar }} />

        <div className="flex-1 min-w-0">
          {/* Header */}
          <button onClick={() => setOpen(!open)}
            className="w-full flex items-start justify-between gap-4 px-5 py-4 text-left hover:bg-white/[0.02] transition-colors">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded"
                  style={{ color: sev.color, background: sev.bg }}>
                  {sev.label}
                </span>
                <span className="font-mono text-xs px-2 py-0.5 rounded"
                  style={{ color: '#4d7a60', background: 'rgba(11,26,20,0.8)', border: '1px solid #234d32' }}>
                  line {rec.line_number}
                </span>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded"
                  style={{ color: '#faae2b', background: 'rgba(250,174,43,0.08)' }}>
                  ~{rec.estimated_saving_pct}% saving
                </span>
              </div>
              <h4 className="font-display text-sm text-[#f2f7f5]">{rec.pattern_name}</h4>
            </div>
            <motion.span className="text-[#4d7a60] shrink-0 mt-1 text-lg"
              animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>↓</motion.span>
          </button>

          {/* Expanded */}
          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="px-5 pb-5 space-y-3"
                  style={{ borderTop: `1px solid #234d32` }}>
                  
                  {/* Description - one line */}
                  <p className="text-sm pt-4" style={{ color: '#8db89e' }}>{rec.description}</p>

                  {/* Code panels side by side */}
                  <div className="flex flex-col md:flex-row gap-3">
                    <CodeBlock code={rec.inefficient_code} label="Before" labelColor="#fa5246" />
                    <CodeBlock code={rec.green_code} label="After" labelColor="#27b67a" />
                  </div>

                  {/* Saving chip only - citation hidden by default */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-mono"
                      style={{ color: '#27b67a' }}>
                      <span>✓</span>
                      <span>Applying this fix saves approximately {rec.estimated_saving_pct}% in resource usage</span>
                    </div>
                    {/* Citation collapsed - academic only */}
                    <details className="text-right">
                      <summary className="font-mono text-xs cursor-pointer select-none"
                        style={{ color: '#4d7a60' }}>source</summary>
                      <p className="font-mono text-xs mt-1 text-right max-w-xs"
                        style={{ color: '#4d7a60' }}>{rec.citation}</p>
                    </details>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}