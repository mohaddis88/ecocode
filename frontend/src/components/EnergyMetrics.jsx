// components/EnergyMetrics.jsx - v2 runtime metrics bars
// Amber/teal/red color system. Clear labels. Readable sizes.

import { motion } from 'framer-motion'

function barColor(pct) {
  if (pct < 40) return '#27b67a'
  if (pct < 75) return '#f4a261'
  return '#fa5246'
}
function timeColor(pct) {
  if (pct < 20) return '#27b67a'
  if (pct < 60) return '#f4a261'
  return '#fa5246'
}

function MetricBar({ label, value, unit, pct, color, delay, explain }) {
  return (
    <div>
      <div className="flex justify-between items-baseline mb-1.5">
        <div>
          <span className="font-mono text-sm" style={{ color: '#8db89e' }}>{label}</span>
          {explain && <p className="font-mono text-xs mt-0.5" style={{ color: '#4d7a60' }}>{explain}</p>}
        </div>
        <span className="font-display text-xl font-bold" style={{ color }}>
          {typeof value === 'number' ? (value < 10 ? value.toFixed(3) : value.toFixed(1)) : value}
          <span className="font-mono text-xs ml-1" style={{ color: '#4d7a60' }}>{unit}</span>
        </span>
      </div>
      <div className="h-2.5 rounded-full overflow-hidden" style={{ background: '#234d32' }}>
        <motion.div className="h-full rounded-full"
          style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}50` }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, pct)}%` }}
          transition={{ duration: 1, delay, ease: 'easeOut' }} />
      </div>
    </div>
  )
}

export default function EnergyMetrics({ runtime }) {
  if (!runtime) return null
  const { cpu_percent, peak_memory_kb, execution_time_s, timed_out, error } = runtime

  return (
    <div className="space-y-5">
      <MetricBar label="CPU Usage" value={cpu_percent} unit="%" pct={cpu_percent}
        color={barColor(cpu_percent)} delay={0.1}
        explain="Higher CPU % = more electricity consumed per run" />
      <MetricBar
        label="Peak Memory"
        value={peak_memory_kb < 1024 ? peak_memory_kb : peak_memory_kb / 1024}
        unit={peak_memory_kb < 1024 ? 'KB' : 'MB'}
        pct={(peak_memory_kb / 1024) * 10}
        color={barColor((peak_memory_kb / 1024) * 10)} delay={0.2}
        explain="Maximum RAM used at any point during execution" />
      <MetricBar label="Execution Time" value={execution_time_s} unit="s"
        pct={(execution_time_s / 10) * 100}
        color={timeColor((execution_time_s / 10) * 100)} delay={0.3}
        explain="Longer runtime = more time drawing electricity" />

      {error && !timed_out && (
        <p className="font-mono text-xs rounded-xl px-4 py-3"
          style={{ color: '#f4a261', background: 'rgba(244,162,97,0.08)', border: '1px solid rgba(244,162,97,0.2)' }}>
          Note: {error} Static analysis results above are still accurate.
        </p>
      )}
      {timed_out && (
        <p className="font-mono text-xs rounded-xl px-4 py-3"
          style={{ color: '#fa5246', background: 'rgba(250,82,70,0.08)', border: '1px solid rgba(250,82,70,0.2)' }}>
          Execution exceeded 10s timeout and was terminated.
        </p>
      )}
    </div>
  )
}
