// pages/Workspace.jsx - EcoCode v2
// Design: amber CTAs, forest green cards, cream text - HappyHues #5

import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import CodeEditor from '../components/CodeEditor'
import { useAnalysis } from '../hooks/useAnalysis'

const DEVICES = [
  { id:'laptop',  label:'Laptop',  icon:'💻', desc:'35W · PUE 1.0', note:'Most common for vibe coding',     color:'#27b67a' },
  { id:'desktop', label:'Desktop', icon:'🖥️', desc:'65W · PUE 1.1', note:'Higher-power workstation',        color:'#0a9396' },
  { id:'server',  label:'Server',  icon:'🗄️', desc:'200W · PUE 1.5', note:'Data center deployment',         color:'#faae2b' },
]

const STEPS = [
  'Parsing AST structure...',
  'Detecting energy patterns...',
  'Running profiler sandbox...',
  'Calculating carbon footprint...',
  'Generating recommendations...',
]

export default function Workspace() {
  const [code, setCode]       = useState('')
  const [device, setDevice]   = useState('laptop')
  const [dragOver, setDragOver] = useState(false)
  const [fileErr, setFileErr] = useState('')
  const [step, setStep]       = useState(0)
  const fileRef  = useRef(null)
  const navigate = useNavigate()
  const { analyze, loading, error } = useAnalysis()

  const handleFile = (file) => {
    setFileErr('')
    if(!file) return
    if(!file.name.endsWith('.py')) { setFileErr('Only .py Python files are accepted.'); return }
    if(file.size > 102400) { setFileErr('File too large. Maximum is 100KB.'); return }
    const r = new FileReader()
    r.onload = e => setCode(String(e.target.result).replace(/\0/g,''))
    r.onerror = () => setFileErr('Could not read file. Try pasting the code directly.')
    r.readAsText(file, 'utf-8')
  }

  const handleAnalyze = async () => {
    setFileErr('')
    const t = code.trim()
    if(!t) { setFileErr('Please enter or upload Python code first.'); return }
    if(t.length < 10) { setFileErr('Code is too short to analyze.'); return }
    setStep(0)
    const iv = setInterval(() => setStep(p => p >= STEPS.length-1 ? p : p+1), 1800)
    const result = await analyze(t, device)
    clearInterval(iv)
    if(result?.report_id) navigate(`/dashboard/${result.report_id}`, { state:{ result, code: t } })
  }

  const lineCount = code ? code.split('\n').length : 0

  return (
    <div className="min-h-screen pt-24 pb-16 px-6">
      <div className="container mx-auto">

        {/* Header */}
        <motion.div initial={{opacity:0,y:-20}} animate={{opacity:1,y:0}} className="mb-10">
          <span className="eyebrow">Workspace</span>
          <h1 className="font-display text-4xl md:text-5xl mt-2 text-[#f2f7f5]">Analyze Your Code</h1>
          <p className="text-[#8db89e] text-lg mt-2 max-w-xl">
            Paste Python code or upload a <span className="font-mono text-[#27b67a]">.py</span> file.
            EcoCode measures CPU, memory, execution time, and carbon footprint.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">

          {/* -- Left: Editor -------------------------------------------- */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            {/* Grid background - same as landing page */}
      <div className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(250,174,43,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(250,174,43,0.04) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }} />

            {/* Upload zone */}
            <motion.div initial={{opacity:0}} animate={{opacity:1}}
              className="rounded-xl border-2 border-dashed cursor-pointer transition-all"
              style={{borderColor:dragOver?'#faae2b':'#234d32', background:dragOver?'rgba(250,174,43,0.04)':''}}
              onDragOver={e=>{e.preventDefault();setDragOver(true)}}
              onDragLeave={()=>setDragOver(false)}
              onDrop={e=>{e.preventDefault();setDragOver(false);handleFile(e.dataTransfer.files[0])}}
              onClick={()=>fileRef.current?.click()}>
              <div className="flex items-center justify-between px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="text-[#faae2b] text-lg">↑</span>
                  <span className="text-[#8db89e] text-sm font-mono">
                    {dragOver?'Drop to upload':'Upload .py file or drag & drop'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {code && <span className="text-[#27b67a] font-mono text-xs">{lineCount} lines</span>}
                  <span className="text-[#4d7a60] text-xs font-mono rounded-lg px-2 py-1"
                    style={{border:'1px solid #234d32'}}>Max 100KB</span>
                </div>
              </div>
              <input ref={fileRef} type="file" accept=".py" className="hidden"
                onChange={e=>{handleFile(e.target.files[0]);e.target.value=''}} />
            </motion.div>

            {/* Editor */}
            <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:0.1}} style={{height:440}}>
              <CodeEditor value={code} onChange={setCode}
                placeholder="# Paste your Python code here, or upload a .py file above." />
            </motion.div>

            {/* Clear */}
            {code&&!loading&&(
              <motion.button initial={{opacity:0}} animate={{opacity:1}}
                onClick={()=>{setCode('');setFileErr('')}}
                className="self-start font-mono text-xs text-[#4d7a60] hover:text-[#fa5246] transition-colors">
                ✕ Clear editor
              </motion.button>
            )}

            {/* Error */}
            <AnimatePresence>
              {(fileErr||error)&&(
                <motion.div initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0}}
                  className="flex items-start gap-2 rounded-xl px-5 py-3.5"
                  style={{background:'rgba(250,82,70,0.08)',border:'1px solid rgba(250,82,70,0.2)'}}>
                  <span className="text-[#fa5246] shrink-0 mt-0.5">⚠</span>
                  <span className="text-[#fa5246] text-sm">
                    {typeof(fileErr||error)==='string' ? (fileErr||error) : 'An error occurred. Please try again.'}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* -- RUN ANALYSIS BUTTON --------------------------------- */}
            <motion.button initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.2}}
              onClick={handleAnalyze} disabled={loading||!code.trim()}
              className="btn-primary glow-amber w-full text-xl py-5 disabled:opacity-40 disabled:cursor-not-allowed">
              {loading
                ?<span className="flex items-center justify-center gap-3">
                  <span className="w-5 h-5 border-2 border-[#00473e] border-t-transparent rounded-full animate-spin"/>
                  Analyzing...
                </span>
                :'⚡ Run Analysis'}
            </motion.button>

            {/* Loading steps */}
            <AnimatePresence>
              {loading&&(
                <motion.div initial={{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} exit={{opacity:0}}
                  className="rounded-xl p-5" style={{background:'rgba(23,46,31,0.8)',border:'1px solid rgba(250,174,43,0.12)'}}>
                  <p className="font-mono text-xs font-bold text-[#faae2b] mb-4">Analysis in progress...</p>
                  <div className="space-y-2.5">
                    {STEPS.map((s,i)=>(
                      <div key={i} className="flex items-center gap-3 text-sm font-mono">
                        <span style={{color:i<step?'#27b67a':i===step?'#faae2b':'#234d32', transition:'color 0.3s'}}>
                          {i<step?'✓':i===step?'→':'○'}
                        </span>
                        <span style={{color:i<step?'#27b67a':i===step?'#f2f7f5':'#4d7a60', transition:'color 0.3s'}}>
                          {s}
                        </span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* -- Right: Sidebar --------------------------------------- */}
          <div className="space-y-5">

            {/* Device selector */}
            <motion.div initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} transition={{delay:0.15}}
              className="rounded-2xl p-5" style={{background:'rgba(23,46,31,0.8)',border:'1px solid rgba(250,174,43,0.12)'}}>
              <h3 className="font-display text-sm text-[#8db89e] mb-1 uppercase tracking-wider">Device Type</h3>
              <p className="text-[#4d7a60] text-xs font-mono mb-4 leading-relaxed">
                Calibrates the CO₂ calculation. Pick the device where this code would run.
              </p>
              <div className="space-y-2">
                {DEVICES.map(opt=>(
                  <button key={opt.id} onClick={()=>setDevice(opt.id)}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left"
                    style={{
                      borderColor:device===opt.id?opt.color:`rgba(35,77,50,0.6)`,
                      background:device===opt.id?`${opt.color}10`:'transparent',
                      boxShadow:device===opt.id?`0 0 12px ${opt.color}20`:''
                    }}>
                    <span className="text-2xl">{opt.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm text-[#f2f7f5]">{opt.label}</span>
                        <span className="font-mono text-xs" style={{color:opt.color}}>{opt.desc}</span>
                      </div>
                      <span className="text-[#4d7a60] text-xs">{opt.note}</span>
                    </div>
                    {device===opt.id&&<span style={{color:opt.color}}>✓</span>}
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Analysis list */}
            <motion.div initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} transition={{delay:0.2}}
              className="rounded-2xl p-5" style={{background:'rgba(23,46,31,0.8)',border:'1px solid rgba(35,77,50,0.6)'}}>
              <h3 className="font-display text-sm text-[#8db89e] mb-4 uppercase tracking-wider">Analysis Includes</h3>
              <ul className="space-y-2.5">
                {[
                  ['🔍','AST pattern detection (7 types)'],
                  ['⚡','CPU % measurement'],
                  ['💾','Peak memory usage'],
                  ['⏱','Execution time'],
                  ['🌫️','CO₂ footprint estimation'],
                  ['📊','Efficiency score (0–100)'],
                  ['💡','Green code recommendations'],
                  ['📄','Downloadable PDF report'],
                ].map(([icon,text],i)=>(
                  <li key={i} className="flex items-center gap-2.5 text-[#8db89e] text-sm">
                    <span className="text-base">{icon}</span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
              <div className="border-t border-[#234d32] mt-4 pt-4 space-y-1.5">
                <p className="text-[#4d7a60] text-xs font-mono">⏱ Max timeout: 10 seconds</p>
                <p className="text-[#4d7a60] text-xs font-mono">🔒 Your code is never stored in our database</p>
                <p className="text-[#4d7a60] text-xs font-mono">📏 Max file size: 100KB</p>
              </div>
            </motion.div>

          </div>
        </div>
      </div>
    </div>
  )
}
