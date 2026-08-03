// pages/Dashboard.jsx
import { useEffect, useState } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import EfficiencyScore from '../components/EfficiencyScore'
import EnergyMetrics from '../components/EnergyMetrics'
import RecommendationCard from '../components/RecommendationCard'
import AirPollutionScene from '../components/AirPollutionScene'
import AIChat from '../components/AIChat'
import { useAuth } from '../hooks/useAuth'
import { generatePDF } from '../utils/pdfExport'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function getPollutionLevel(co2) {
  if (co2 < 0.001) return 'clean'
  if (co2 < 0.01)  return 'light'
  if (co2 < 0.1)   return 'moderate'
  if (co2 < 1.0)   return 'heavy'
  return 'critical'
}

// -- Tooltip --------------------------------------------------------------
function Tip({ text }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative inline-block ml-1.5">
      <button
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        className="w-4 h-4 rounded-full flex items-center justify-center font-mono text-xs"
        style={{ border: '1px solid #4d7a60', color: '#4d7a60' }}>?</button>
      <AnimatePresence>
        {show && (
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="absolute bottom-6 left-1/2 -translate-x-1/2 w-56 rounded-xl p-3 z-50 text-xs font-mono leading-relaxed"
            style={{ background: 'rgba(17,35,24,0.98)', border: '1px solid rgba(250,174,43,0.2)', color: '#8db89e' }}>
            {text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// -- Score interpretation (Cleaned up as requested) ------------------------
function ScoreCard({ score }) {
  const msg =
    score >= 80 ? 'Excellent. Code follows green coding principles with minimal energy waste.' :
    score >= 60 ? 'Good. A few patterns found that can be optimized.' :
    score >= 40 ? 'Moderate. Multiple inefficient patterns detected. Fixing these reduces energy use by 2040%.' :
                  'High inefficiency. Critical energy-draining patterns detected.'
                  
  const color = score >= 70 ? '#27b67a' : score >= 40 ? '#f4a261' : '#fa5246'
  
  return (
    <div className="mt-3 rounded-xl p-3 text-sm leading-relaxed text-center"
      style={{ background: `${color}0d`, border: `1px solid ${color}25`, color }}>
      {msg}
    </div>
  )
}

// -- Scale Amplifier -------------------------------------------------------
function ScaleAmplifier({ baseCO2, runs, setRuns }) {
  const PRESETS = [
    { label: '1 run',    value: 1 },
    { label: '1K',       value: 1_000 },
    { label: '100K',     value: 100_000 },
    { label: '1M',       value: 1_000_000 },
    { label: '10M/day',  value: 10_000_000 },
  ]

  const totalCO2 = baseCO2 * runs
  const carKm    = totalCO2 / 170
  const trees    = totalCO2 / 40000
  const phones   = totalCO2 / 6.4

  const scaleColor =
    totalCO2 > 10000 ? '#fa5246' :
    totalCO2 > 100   ? '#faae2b' :
    totalCO2 > 1     ? '#f4a261' : '#27b67a'

  const fmt = (n) => {
    if (n < 0.001) return '<0.001g'
    if (n < 1)     return `${n.toFixed(4)}g`
    if (n < 1000)  return `${n.toFixed(2)}g`
    if (n < 1e6)   return `${(n / 1000).toFixed(2)}kg`
    return `${(n / 1e6).toFixed(3)} tonnes`
  }

  return (
    <div className="rounded-xl p-5" style={{ background: '#172e1f', border: '1px solid rgba(250,174,43,0.15)' }}>
      <div className="flex items-center justify-between mb-1">
        <span className="font-mono text-xs" style={{ color: '#4d7a60' }}>Scale Amplifier</span>
        <span className="font-mono text-xs font-bold" style={{ color: scaleColor }}>
          {fmt(totalCO2)} at {runs.toLocaleString()} runs
        </span>
      </div>
      <p className="text-sm mb-4" style={{ color: '#8db89e' }}>
        Drag to see real-world environmental impact at production scale. The air quality scene above updates live.
      </p>

      <div className="flex flex-wrap gap-2 mb-3">
        {PRESETS.map(p => (
          <button key={p.value} onClick={() => setRuns(p.value)}
            className="px-3 py-1 rounded-lg font-mono text-xs transition-all"
            style={{
              background: runs === p.value ? '#faae2b' : 'rgba(35,77,50,0.4)',
              color: runs === p.value ? '#00473e' : '#8db89e',
              border: `1px solid ${runs === p.value ? '#faae2b' : '#faae2b'}`,
              fontWeight: runs === p.value ? 700 : 400,
            }}>
            {p.label}
          </button>
        ))}
      </div>

      <input type="range" min={1} max={10_000_000} step={1000}
        value={runs} onChange={e => setRuns(Number(e.target.value))}
        className="w-full h-2 rounded-full appearance-none cursor-pointer mb-4"
        style={{ accentColor: '#faae2b', background: '#234d32' }} /> 

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: '💨', label: 'Total CO₂',      value: fmt(totalCO2),                                                                                        color: scaleColor },
          { icon: '🚗', label: 'Car km',        value: carKm < 0.001 ? '<0.001 km' : carKm > 1000 ? `${(carKm/1000).toFixed(1)}k km` : `${carKm.toFixed(3)} km`, color: '#f4a261' },
          { icon: '🌳', label: 'Trees/yr',      value: trees < 0.001 ? '<0.001'    : trees > 1    ? `${trees.toFixed(1)}`            : `${trees.toFixed(4)}`,    color: '#27b67a' },
          { icon: '🔋', label: 'Phone charges', value: phones < 1    ? `${phones.toFixed(3)}`     : phones > 1000 ? `${(phones/1000).toFixed(1)}k` : `${phones.toFixed(1)}`, color: '#0a9396' },
        ].map((item, i) => (
          <div key={i} className="rounded-xl p-3 text-center"
            style={{ background: 'rgba(11,26,20,0.8)', border: '1px solid #234d32' }}>
            <span className="text-xl block mb-1">{item.icon}</span>
            <span className="font-display text-sm font-bold block" style={{ color: item.color }}>{item.value}</span>
            <span className="font-mono text-xs block mt-0.5" style={{ color: '#4d7a60' }}>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// -- Main Dashboard --------------------------------------------------------
export default function Dashboard() {
  const { id }       = useParams()
  const location     = useLocation()
  const navigate     = useNavigate()
  const { getToken } = useAuth()

  const [report, setReport]       = useState(location.state?.result || null)
  const [code]                    = useState(location.state?.code   || null)
  const [loading, setLoading]     = useState(!location.state?.result)
  const [error, setError]         = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  
  // Shared state for the Scale Amplifier and Air Pollution Scene
  const [runs, setRuns] = useState(10000)

  useEffect(() => {
    if (report) return
    const load = async () => {
      try {
        const token = await getToken()
        const res   = await fetch(`${API_URL}/reports/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) throw new Error('Report not found.')
        setReport(await res.json())
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  if (loading) return (
    <div className="min-h-screen pt-16 flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-t-transparent rounded-full animate-spin mx-auto mb-4"
          style={{ borderColor: '#faae2b', borderTopColor: 'transparent' }} />
        <p className="font-mono text-sm" style={{ color: '#8db89e' }}>Loading report...</p>
      </div>
    </div>
  )

  if (error || !report) return (
    <div className="min-h-screen pt-16 flex items-center justify-center px-6">
      <div className="text-center rounded-2xl p-10 max-w-md"
        style={{ background: 'rgba(23,46,31,0.8)', border: '1px solid rgba(250,82,70,0.2)' }}>
        <p className="font-mono text-lg mb-4" style={{ color: '#fa5246' }}>
          ⚠ {error || 'Report not found'}
        </p>
        <button onClick={() => navigate('/workspace')} className="btn-primary">
          Run New Analysis
        </button>
      </div>
    </div>
  )

  // Dynamic pollution calculations based on the Scale Amplifier
  const baseCO2 = report.carbon?.co2_grams || 0
  const scaledCO2 = baseCO2 * runs
  const level = getPollutionLevel(scaledCO2)

  // Single Source of Truth for issues
  const issueCount = report.recommendations?.length || 0

  const handlePDF = () => {
    try {
      generatePDF(report, id)
    } catch (err) {
      console.error('PDF error:', err)
      alert(`Could not generate PDF: ${err.message}`)
    }
  }

  const TABS = [
    { id: 'overview',        label: 'Overview' },
    { id: 'recommendations',  label: `Recommendations${issueCount > 0 ? ` (${issueCount})` : ''}` },
    { id: 'chat',             label: 'AI Assistant' },
  ]

  return (
    <div className="min-h-screen pb-16" style={{ background: '#0b1a14' }}>

      {/* -- Header / tab bar --------------------------------------- */}
      <div className="pt-16" style={{ borderBottom: '1px solid #234d32', background: '#112318' }}>
        <div className="container mx-auto px-6">

          <div className="flex items-start justify-between gap-4 py-5">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="font-mono text-xs" style={{ color: '#4d7a60' }}>Analysis</span>
                <span style={{ color: '#234d32' }}>/</span>
                <span className="font-mono text-xs" style={{ color: '#faae2b' }}>
                  {(id || '').slice(0, 12)}...
                </span>
              </div>
              <h1 className="font-display text-2xl" style={{ color: '#f2f7f5' }}>
                Code Health Report
              </h1>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                {/* Score pill */}
                {(() => {
                  const s = report.efficiency_score || 0
                  const c = s >= 70 ? '#27b67a' : s >= 40 ? '#f4a261' : '#fa5246'
                  return (
                    <span className="font-mono text-xs px-3 py-1 rounded-full font-bold"
                      style={{ color: c, background: `${c}15`, border: `1px solid ${c}35` }}>
                      {Math.round(s)}/100
                    </span>
                  )
                })()}
                
                {/* Accurate Header Issue Badge */}
                {issueCount > 0 && (
                  <span className="font-mono text-xs px-3 py-1 rounded-full"
                    style={{ color: '#fa5246', background: 'rgba(250,82,70,0.08)', border: '1px solid rgba(250,82,70,0.2)' }}>
                    {issueCount} issue{issueCount !== 1 ? 's' : ''} found
                  </span>
                )}
                
                <span className="font-mono text-xs" style={{ color: '#4d7a60' }}>
                  {report.device_type} · {report.created_at ? new Date(report.created_at).toLocaleString('en-MY') : ''}
                </span>
              </div>
            </div>

            <div className="flex gap-2 shrink-0">
              <button onClick={handlePDF} className="btn-ghost text-sm py-2 px-4">
                ↓ PDF
              </button>
              <button onClick={() => navigate('/workspace')} className="btn-primary text-sm py-2 px-4">
                New Analysis
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex -mb-px">
            {TABS.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className="px-4 py-2.5 font-mono text-sm transition-colors"
                style={{
                  color: activeTab === tab.id ? '#f2f7f5' : '#4d7a60',
                  borderBottom: activeTab === tab.id ? '2px solid #faae2b' : '2px solid transparent',
                  background: 'transparent',
                }}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 mt-10">

        {/* -- OVERVIEW TAB ---------------------------------------- */}
        {activeTab === 'overview' && (
          <motion.div key="overview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="space-y-5 mt-5">

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              
              {/* 3/4 Width Column for Efficiency Score */}
              <div className="rounded-xl p-5 flex flex-col items-center justify-center lg:col-span-3"
                style={{ background: '#172e1f', border: '1px solid #234d32' }}>
                <span className="font-mono text-xs mb-2" style={{ color: '#4d7a60' }}>Efficiency Score</span>
                <EfficiencyScore score={report.efficiency_score || 0} />
                
                {/* Cleaned ScoreCard without the extra text */}
                <ScoreCard score={report.efficiency_score || 0} />
              </div>

              {/* 1/4 Width Column for Stacking the 4 Metrics */}
              <div className="flex flex-col gap-3 lg:col-span-1">
                {[
                  {
                    label: 'CPU Usage',
                    value: `${(report.runtime?.cpu_percent || 0).toFixed(1)}%`,
                    color: (report.runtime?.cpu_percent || 0) > 80 ? '#fa5246' : (report.runtime?.cpu_percent || 0) > 40 ? '#f4a261' : '#27b67a',
                    tip: 'How hard the CPU worked. High % = more electricity burned per execution.',
                  },
                  {
                    label: 'Peak Memory',
                    value: `${(report.runtime?.peak_memory_kb || 0).toFixed(0)} KB`,
                    color: '#0a9396',
                    tip: 'Maximum RAM used at any point during execution.',
                  },
                  {
                    label: 'Exec Time',
                    value: `${(report.runtime?.execution_time_s || 0).toFixed(3)}s`,
                    color: (report.runtime?.execution_time_s || 0) > 5 ? '#fa5246' : (report.runtime?.execution_time_s || 0) > 1 ? '#f4a261' : '#27b67a',
                    tip: 'Total wall-clock time. Longer runtime = more electricity consumed.',
                  },
                  {
                    label: 'CO₂ / run',
                    value: baseCO2 < 0.001 ? '<0.001g' : `${baseCO2.toFixed(6)}g`,
                    color: '#faae2b',
                    tip: 'CO₂ per execution. Malaysia grid: 774 gCO₂/kWh (Suruhanjaya Tenaga, 2022).',
                  },
                ].map((m, i) => (
                  <div key={i} className="rounded-xl p-4 flex flex-col justify-between"
                    style={{ background: '#172e1f', border: '1px solid #234d32' }}>
                    <div className="flex items-center">
                      <span className="font-mono text-xs" style={{ color: '#4d7a60' }}>{m.label}</span>
                      <Tip text={m.tip} />
                    </div>
                    <span className="font-display text-xl font-bold mt-2" style={{ color: m.color }}>
                      {m.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Air pollution scene synced with Scale Amplifier */}
            <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #234d32' }}>
              <div className="flex items-center justify-between px-5 py-3"
                style={{ background: '#172e1f', borderBottom: '1px solid #234d32' }}>
                <div>
                  <span className="font-mono text-xs" style={{ color: '#4d7a60' }}>
                    Carbon Footprint Visualizer
                  </span>
                  {runs > 1 && (
                    <span className="font-mono text-xs ml-3 font-bold" style={{ color: '#faae2b' }}>
                      Showing {runs.toLocaleString()} runs
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs" style={{ color: '#4d7a60' }}>
                  Malaysia · 774 gCO₂/kWh · Suruhanjaya Tenaga 2022
                </span>
              </div>
              
              <AirPollutionScene pollutionLevel={level} co2Grams={scaledCO2} />
              
              <div className="grid grid-cols-3 gap-3 p-4"
                style={{ background: '#172e1f', borderTop: '1px solid #234d32' }}>
                {[
                  { label: runs > 1 ? `CO₂ (${runs.toLocaleString()} runs)` : 'CO₂ Emitted', value: scaledCO2 < 0.001 ? '<0.001g' : scaledCO2 < 1000 ? `${scaledCO2.toFixed(6)}g` : scaledCO2 < 1e6 ? `${(scaledCO2 / 1000).toFixed(2)}kg` : `${(scaledCO2 / 1e6).toFixed(3)}t`, color: '#faae2b' },
                  { label: 'Car equivalent', value: (() => { const k = scaledCO2 / 170; return k < 0.001 ? '<0.001 km' : k > 1000 ? `${(k / 1000).toFixed(1)}k km` : `${k.toFixed(4)} km` })(), color: '#f4a261' },
                  { label: 'Phone charges',  value: (() => { const p = scaledCO2 / 6.4; return p < 0.001 ? '<0.001' : p > 1000 ? `${(p / 1000).toFixed(1)}k` : `${p.toFixed(3)}` })(), color: '#0a9396' },
                ].map((eq, i) => (
                  <div key={i} className="text-center">
                    <div className="font-display text-lg font-bold" style={{ color: eq.color }}>{eq.value}</div>
                    <div className="font-mono text-xs mt-0.5" style={{ color: '#4d7a60' }}>{eq.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Scale Amplifier */}
            <ScaleAmplifier baseCO2={baseCO2} runs={runs} setRuns={setRuns} />

            {/* Runtime bars */}
            <div className="rounded-xl p-5" style={{ background: '#172e1f', border: '1px solid #234d32' }}>
              <span className="font-mono text-xs block mb-4" style={{ color: '#4d7a60' }}>
                Runtime Breakdown
              </span>
              <EnergyMetrics runtime={report.runtime} />
            </div>

            {report.static_only && (
              <div className="rounded-xl px-4 py-3 font-mono text-sm"
                style={{ background: 'rgba(244,162,97,0.06)', border: '1px solid rgba(244,162,97,0.2)', color: '#f4a261' }}>
                Dynamic profiling was unavailable for this submission. AST pattern results are still accurate.
              </div>
            )}
          </motion.div>
        )}

        {/* -- RECOMMENDATIONS TAB --------------------------------- */}
        {activeTab === 'recommendations' && (
          <motion.div key="recommendations" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-8 space-y-3">

            {/* Bigger, Spaced Severity Tags */}
            <div className="flex items-center justify-between px-5 py-4 rounded-xl"
              style={{ background: '#172e1f', border: '1px solid #234d32' }}>
              <div className="flex items-center gap-4">
                {['high', 'medium', 'low'].map(sev => {
                  const count = (report.recommendations || []).filter(r => r.severity === sev).length
                  if (!count) return null
                  const c = { high: '#fa5246', medium: '#f4a261', low: '#27b67a' }[sev]
                  return (
                    <span key={sev} className="flex items-center gap-2 font-mono text-sm px-3 py-1.5 rounded-lg font-bold transition-colors" 
                      style={{ color: c, background: `${c}15`, border: `1px solid ${c}30` }}>
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: c }} />
                      {count} {sev.toUpperCase()}
                    </span>
                  )
                })}
              </div>
              {issueCount > 0 && (
                <span className="font-mono text-xs" style={{ color: '#4d7a60' }}>
                  avg ~{Math.round(
                    (report.recommendations || []).reduce((s, r) => s + (r.estimated_saving_pct || 0), 0) /
                    issueCount
                  )}% saving per fix
                </span>
              )}
            </div>

            {issueCount === 0 ? (
              <div className="rounded-xl p-12 text-center"
                style={{ background: '#172e1f', border: '1px solid rgba(39,182,122,0.2)' }}>
                <div className="text-5xl mb-3">🌿</div>
                <h3 className="font-display text-xl mb-1" style={{ color: '#27b67a' }}>Clean Code</h3>
                <p style={{ color: '#8db89e' }}>No energy inefficiency patterns detected.</p>
              </div>
            ) : (
              (report.recommendations || []).map((rec, i) => (
                <RecommendationCard key={`${rec.pattern_id || i}-${i}`} rec={rec} index={i} />
              ))
            )}
          </motion.div>
        )}

        {/* -- AI CHAT TAB ----------------------------------------- */}
        {activeTab === 'chat' && (
          <motion.div key="chat" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
            <AIChat report={report} code={code} />
          </motion.div>
        )}

      </div>
    </div>
  )
}