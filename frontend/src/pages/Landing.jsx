// pages/Landing.jsx - EcoCode v2 Landing Page
// Design: HappyHues #5 palette - forest green bg + amber accent + cream text
// Features: Three.js 3D globe, mesh background, animated counters, proper typography

import { useEffect, useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

// -- Animated mesh/blob background -----------------------------------------
function MeshBackground() {
  const canvasRef = useRef(null)
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let animId, t = 0
    const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight }
    resize()
    window.addEventListener('resize', resize)
    const draw = () => {
      const W = canvas.width, H = canvas.height
      ctx.clearRect(0, 0, W, H)
      t += 0.004
      const blobs = [
        { x: W*(0.15+0.12*Math.sin(t*0.7)), y: H*(0.25+0.1*Math.cos(t*0.5)), r: W*0.4,  c:'rgba(39,182,122,0.07)' },
        { x: W*(0.75+0.08*Math.cos(t*0.6)), y: H*(0.5+0.12*Math.sin(t*0.8)), r: W*0.45, c:'rgba(10,147,150,0.05)' },
        { x: W*(0.5+0.1*Math.sin(t*0.4+1)), y: H*(0.75+0.07*Math.cos(t*0.9)),r: W*0.35, c:'rgba(250,174,43,0.04)' },
      ]
      blobs.forEach(b => {
        const g = ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,b.r)
        g.addColorStop(0, b.c); g.addColorStop(1,'transparent')
        ctx.fillStyle = g; ctx.fillRect(0,0,W,H)
      })
      // grid
      ctx.strokeStyle='rgba(35,77,50,0.25)'; ctx.lineWidth=0.5
      for(let x=0;x<=W;x+=80){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
      for(let y=0;y<=H;y+=80){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
      animId = requestAnimationFrame(draw)
    }
    draw()
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize',resize) }
  }, [])
  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" aria-hidden />
}

// -- 3D Earth Globe using Three.js -----------------------------------------
function EarthGlobe() {
  const mountRef = useRef(null)
  useEffect(() => {
    if (!mountRef.current) return
    let renderer, animId
    const init = async () => {
      const THREE = await import('three')
      const scene    = new THREE.Scene()
      const camera   = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
      camera.position.z = 2.8
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.setSize(400, 400)
      renderer.setClearColor(0x000000, 0)
      if (mountRef.current) mountRef.current.appendChild(renderer.domElement)

      // Build earth texture on canvas
      const tc = document.createElement('canvas')
      tc.width = 512; tc.height = 256
      const ctx = tc.getContext('2d')
      const og = ctx.createLinearGradient(0,0,512,256)
      og.addColorStop(0,'#091f12'); og.addColorStop(0.5,'#0c2a18'); og.addColorStop(1,'#061610')
      ctx.fillStyle=og; ctx.fillRect(0,0,512,256)
      ctx.fillStyle='#1a5c35'
      ;[[110,75,75,55],[185,60,95,75],[65,140,55,45],[285,88,65,50],[355,118,75,60],[205,158,38,28],[440,78,55,45]].forEach(([x,y,w,h])=>{
        ctx.beginPath(); ctx.ellipse(x,y,w/2,h/2,0,0,Math.PI*2); ctx.fill()
      })
      // amber pole glow
      const pg = ctx.createRadialGradient(256,8,5,256,8,55)
      pg.addColorStop(0,'rgba(250,174,43,0.35)'); pg.addColorStop(1,'rgba(250,174,43,0)')
      ctx.fillStyle=pg; ctx.fillRect(0,0,512,70)

      const mat = new THREE.MeshPhongMaterial({ map: new THREE.CanvasTexture(tc), specular: new THREE.Color(0x27b67a), shininess:20, transparent:true, opacity:0.95 })
      const earth = new THREE.Mesh(new THREE.SphereGeometry(1,64,64), mat)
      scene.add(earth)

      // Atmosphere
      const atmMat = new THREE.MeshPhongMaterial({ color:0x27b67a, transparent:true, opacity:0.05, side:THREE.BackSide })
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.05,32,32), atmMat))

      // Amber orbit ring
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.007, 16, 100),
        new THREE.MeshBasicMaterial({ color:0xfaae2b, transparent:true, opacity:0.5 })
      )
      ring.rotation.x = Math.PI/2.3; scene.add(ring)

      // Teal inner ring
      const ring2 = new THREE.Mesh(
        new THREE.TorusGeometry(1.08, 0.004, 16, 100),
        new THREE.MeshBasicMaterial({ color:0x0a9396, transparent:true, opacity:0.4 })
      )
      ring2.rotation.x = -Math.PI/3; ring2.rotation.z = Math.PI/4; scene.add(ring2)

      // Data particles
      const pGeo = new THREE.BufferGeometry()
      const n = 200, pos = new Float32Array(n*3)
      for(let i=0;i<n;i++){
        const theta=Math.random()*Math.PI*2, phi=Math.acos(2*Math.random()-1), r=1.3+Math.random()*0.5
        pos[i*3]=r*Math.sin(phi)*Math.cos(theta); pos[i*3+1]=r*Math.sin(phi)*Math.sin(theta); pos[i*3+2]=r*Math.cos(phi)
      }
      pGeo.setAttribute('position', new THREE.BufferAttribute(pos,3))
      const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color:0xfaae2b, size:0.018, transparent:true, opacity:0.6 }))
      scene.add(particles)

      scene.add(new THREE.AmbientLight(0x112318, 1.5))
      const sun = new THREE.DirectionalLight(0xf2f7f5, 2.5); sun.position.set(3,2,3); scene.add(sun)
      const al = new THREE.PointLight(0xfaae2b,1.8,6); al.position.set(-2,1,2); scene.add(al)
      const gl = new THREE.PointLight(0x27b67a,1.0,5); gl.position.set(2,-1,-2); scene.add(gl)

      const animate = () => {
        animId = requestAnimationFrame(animate)
        earth.rotation.y += 0.003
        particles.rotation.y -= 0.001
        ring.rotation.z += 0.002
        ring2.rotation.x -= 0.001
        renderer.render(scene, camera)
      }
      animate()
    }
    init().catch(console.error)
    return () => {
      cancelAnimationFrame(animId)
      if (renderer && mountRef.current?.contains(renderer.domElement)) {
        mountRef.current.removeChild(renderer.domElement)
        renderer.dispose()
      }
    }
  }, [])
  return (
    <div ref={mountRef} className="w-[400px] h-[400px] shrink-0 animate-float"
      style={{ filter:'drop-shadow(0 0 40px rgba(39,182,122,0.25)) drop-shadow(0 0 80px rgba(250,174,43,0.12))' }}
      aria-hidden />
  )
}

// -- Count-up number --------------------------------------------------------
function CountUp({ to, suffix='', delay=0 }) {
  const [val, setVal] = useState(0)
  const [started, setStarted] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if(e.isIntersecting) setStarted(true) }, { threshold:0.4 })
    if(ref.current) obs.observe(ref.current)
    return () => obs.disconnect()
  }, [])
  useEffect(() => {
    if(!started) return
    const t = setTimeout(() => {
      let s=0; const step=(to/2000)*16
      const i = setInterval(() => { s+=step; if(s>=to){setVal(to);clearInterval(i)}else setVal(s) }, 16)
    }, delay)
    return () => clearTimeout(t)
  }, [started, to, delay])
  return <span ref={ref}>{Math.floor(val)}{suffix}</span>
}

// -- Floating stat card ------------------------------------------------------
function FloatingCard({ style, delay, icon, label, value, sub, color }) {
  return (
    <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay,duration:0.6}}
      className="absolute glass rounded-xl px-3 py-2.5 min-w-[130px] shadow-xl z-20"
      style={{ ...style, borderColor:`${color}30` }}>
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-sm">{icon}</span>
        <span className="font-mono text-xs text-[#8db89e]">{label}</span>
      </div>
      <div className="font-display text-lg font-bold" style={{color}}>{value}</div>
      <div className="font-mono text-xs text-[#4d7a60]">{sub}</div>
    </motion.div>
  )
}

// -- Main -------------------------------------------------------------------
export default function Landing() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const statsRef = useRef(null)
  const statsInView = useInView(statsRef, { once: true, margin: '-80px' })

  return (
    <div className="noise">

      {/* -- HERO ------------------------------------------------------- */}
      <section className="relative min-h-screen flex items-center overflow-hidden pt-16">
        <MeshBackground />
        <div className="container mx-auto px-6 relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-16">

            {/* Text */}
            <div className="flex-1 max-w-2xl">
              <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{duration:0.5}} className="mb-6">
                <span className="chip chip-amber">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#faae2b] animate-pulse" />
                  Green Software Engineering · FYP-2 · SEGi University
                </span>
              </motion.div>

              <motion.h1 initial={{opacity:0,y:30}} animate={{opacity:1,y:0}} transition={{duration:0.7,delay:0.1}}
                className="font-display font-bold mb-6 leading-none"
                style={{ fontSize: 'clamp(3rem, 8vw, 5.5rem)' }}>
                Your code has<br />
                a <span className="text-gradient">carbon cost.</span>
              </motion.h1>

              <motion.p initial={{opacity:0}} animate={{opacity:1}} transition={{duration:0.7,delay:0.3}}
                className="text-xl text-[#f2f7f5] mb-2">
                EcoCode analyzes Python scripts for energy inefficiency -
              </motion.p>
              <motion.p initial={{opacity:0}} animate={{opacity:1}} transition={{duration:0.7,delay:0.4}}
                className="text-lg text-[#8db89e] mb-10">
                measuring CPU, memory, execution time, and CO₂ footprint.
                Making green coding as normal as fixing a bug.
              </motion.p>

              <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{duration:0.6,delay:0.55}}
                className="flex flex-col sm:flex-row gap-4">
                <button onClick={() => navigate(user ? '/workspace' : '/auth')}
                  className="btn-primary glow-amber text-base px-8 py-4">
                  Analyze Your Code →
                </button>
                <button onClick={() => document.getElementById('stats')?.scrollIntoView({behavior:'smooth'})}
                  className="btn-ghost text-base px-8 py-4">
                  See the Numbers
                </button>
              </motion.div>

              <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:0.8}}
                className="flex flex-wrap gap-4 mt-8">
                {['IEA SCI Standard','Free · No card','Code never stored'].map(b => (
                  <span key={b} className="text-[#4d7a60] text-xs font-mono flex items-center gap-1.5">
                    <span className="text-[#27b67a]">✓</span> {b}
                  </span>
                ))}
              </motion.div>
            </div>

            {/* Globe */}
            <motion.div initial={{opacity:0,scale:0.85}} animate={{opacity:1,scale:1}} transition={{duration:1,delay:0.2}}
              className="hidden lg:block relative">
              <EarthGlobe />
              <FloatingCard style={{top:'-1rem',left:'-6rem'}} delay={1.2} icon="⚡" label="CPU Usage" value="82%" sub="High - inefficient" color="#fa5246" />
              <FloatingCard style={{bottom:'-1.5rem',right:'-2rem'}} delay={1.5} icon="🌫️" label="CO₂/run" value="0.047g" sub="Laptop · IEA 2023" color="#faae2b" />
              <FloatingCard style={{top:'50%',right:'-8rem',transform:'translateY(-50%)'}} delay={1.8} icon="📊" label="Score" value="38/100" sub="7 patterns found" color="#f4a261" />
            </motion.div>
          </div>
        </div>

        <motion.div animate={{y:[0,8,0]}} transition={{repeat:Infinity,duration:2.5}}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-[#4d7a60]">
          <span className="text-xs font-mono">scroll to explore</span>
          <div className="w-px h-8 bg-gradient-to-b from-[#234d32] to-transparent" />
        </motion.div>
      </section>

      {/* -- STATS ------------------------------------------------------- */}
      <section id="stats" className="section section-alt border-y border-[#234d32]/50">
        <div className="container mx-auto px-6">
          <motion.div initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true}} className="text-center mb-16">
            <span className="eyebrow">Reality Check</span>
            <h2 className="font-display text-4xl md:text-5xl mt-3 text-[#f2f7f5]">
              The code we write<br />
              <span className="text-gradient">has a carbon cost</span>
            </h2>
            <p className="mt-4 max-w-xl mx-auto text-lg text-[#8db89e]">
              Every inefficient algorithm running in a data center burns real electricity.
            </p>
          </motion.div>

          <div ref={statsRef} className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            {[
              { to:2,   suffix:'.1%', label:'of global electricity consumed by digital tech',            src:'ITU, 2025',                 color:'#faae2b' },
              { to:150, suffix:'%',   label:'rise in tech company indirect carbon emissions 2020-2023',  src:'Reuters, 2025',             color:'#fa5246' },
              { to:20,  suffix:'%',   label:'energy reduction possible with smarter code structure',      src:'Felix & Mohankumar, 2024', color:'#27b67a' },
              { to:774, suffix:'g',   label:'CO₂ emitted per kWh of electricity - global average',        src:'Suruhanjaya Tenaga, 2022',                 color:'#0a9396' },
            ].map((s,i) => (
              <motion.div key={i} initial={{opacity:0,y:30}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:i*0.1}}
                className="glass rounded-2xl p-6 text-center">
                <div className="font-display font-bold mb-3" style={{fontSize:'clamp(2.5rem,6vw,3.5rem)',color:s.color}}>
                  {statsInView && <CountUp to={s.to} suffix={s.suffix} delay={i*200} />}
                </div>
                <p className="text-[#f2f7f5] text-sm leading-snug mb-2">{s.label}</p>
                <span className="text-xs font-mono text-[#4d7a60]">{s.src}</span>
              </motion.div>
            ))}
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {[
              { icon:'🚗', title:'The Scale Problem',    body:'Saving 1g CO₂ per execution seems tiny. But 10 million daily runs = 10kg/day, 3.6 tonnes/year. Scale is everything.', color:'#faae2b' },
              { icon:'🤖', title:'The Vibe Coding Gap',  body:'AI-generated code has 30-40% more nested loops and redundant calculations than handwritten code. It works - but wastes energy.', color:'#0a9396' },
              { icon:'🌍', title:'The Opportunity',      body:'The UN ITU (2025) lists green software engineering as a key lever for reducing tech emissions. Code quality is now an environmental issue.', color:'#27b67a' },
            ].map((c,i) => (
              <motion.div key={i} initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:i*0.12}}
                className="rounded-2xl p-6 bg-[#172e1f] border" style={{borderColor:`${c.color}25`}}>
                <div className="text-3xl mb-4">{c.icon}</div>
                <h4 className="font-display text-base mb-2" style={{color:c.color}}>{c.title}</h4>
                <p className="text-[#8db89e] text-sm leading-relaxed">{c.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* -- HOW IT WORKS ------------------------------------------------ */}
      <section className="section">
        <div className="container mx-auto px-6">
          <motion.div initial={{opacity:0}} whileInView={{opacity:1}} viewport={{once:true}} className="text-center mb-16">
            <span className="eyebrow">Pipeline</span>
            <h2 className="font-display text-4xl md:text-5xl mt-3 text-[#f2f7f5]">
              Three steps to<br /><span className="text-gradient-green">greener code</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { step:'01', icon:'📂', title:'Upload Your Code',  body:'Paste Python code or upload a .py file up to 100KB. Choose device type - laptop, desktop, or server - for accurate CO₂ calibration.', color:'#faae2b' },
              { step:'02', icon:'⚡', title:'Hybrid Analysis',   body:'AST static analysis + dynamic runtime profiling run simultaneously. Finds nested loops, redundant calculations, and 5 more energy patterns.', color:'#0a9396' },
              { step:'03', icon:'🌱', title:'Get Green',         body:'See your CO₂ as live air pollution. And get green code alternatives with before/after code and estimated % energy savings for every issue.', color:'#27b67a' },
            ].map((s,i) => (
              <motion.div key={i} initial={{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:i*0.15}}
                className="relative rounded-2xl p-8 bg-[#172e1f] border border-[#234d32] overflow-hidden">
                <span className="absolute -top-4 -right-2 font-display text-8xl font-bold select-none pointer-events-none"
                  style={{color:s.color, opacity:0.06}}>{s.step}</span>
                <div className="relative z-10">
                  <div className="text-4xl mb-4">{s.icon}</div>
                  <span className="font-mono text-xs mb-3 block" style={{color:s.color}}>STEP {s.step}</span>
                  <h3 className="font-display text-xl text-[#f2f7f5] mb-3">{s.title}</h3>
                  <p className="text-[#8db89e] leading-relaxed">{s.body}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* -- FEATURES ---------------------------------------------------- */}
      <section className="section section-alt border-t border-[#234d32]/50">
        <div className="container mx-auto px-6">
          <motion.div initial={{opacity:0}} whileInView={{opacity:1}} viewport={{once:true}} className="text-center mb-16">
            <span className="eyebrow">Features</span>
            <h2 className="font-display text-4xl mt-3 text-[#f2f7f5]">
              Everything you need to<br /><span className="text-gradient">write greener code</span>
            </h2>
          </motion.div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon:'🔍', title:'AST Analysis',       body:'7 energy smell types detected statically - no execution needed.',         color:'#faae2b' },
              { icon:'⚡', title:'Runtime Profiling',  body:'Real CPU %, memory, and execution time in a safe sandbox.',               color:'#0a9396' },
              { icon:'🌫️', title:'CO₂ Visualizer',    body:'Animated city skyline where smog density responds to your CO₂ score.',  color:'#f4a261' },
              { icon:'💡', title:'Green Alternatives', body:'Before/after code with exact line mentioned for every issue found.',                color:'#27b67a' },
              { icon:'📊', title:'Efficiency Score',   body:'Single 0–100 score readable by anyone - technical or not.',             color:'#faae2b' },
              { icon:'📜', title:'PDF Reports',        body:'Downloadable, formatted analysis report with Green Alternatives.',          color:'#0a9396' },
              { icon:'🕒', title:'History',            body:'All reports saved. Track your green coding improvement over time.',     color:'#27b67a' },
              { icon:'🔒', title:'Privacy First',      body:'Code never stored. Only metrics saved. HTTPS throughout.',             color:'#8db89e' },
            ].map((f,i) => (
              <motion.div key={i} initial={{opacity:0,y:16}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:i*0.06}}
                className="rounded-xl p-5 bg-[#172e1f] border border-[#234d32] hover:border-opacity-60 transition-all"
                style={{borderTopColor:`${f.color}50`, borderTopWidth:2}}>
                <span className="text-2xl block mb-3">{f.icon}</span>
                <h4 className="font-display text-sm text-[#f2f7f5] mb-2">{f.title}</h4>
                <p className="text-[#8db89e] text-sm leading-relaxed">{f.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* -- CTA --------------------------------------------------------- */}
      <section className="section">
        <div className="container-sm mx-auto px-6">
          <motion.div initial={{opacity:0,scale:0.96}} whileInView={{opacity:1,scale:1}} viewport={{once:true}}
            className="relative rounded-3xl p-12 md:p-16 text-center overflow-hidden"
            style={{background:'linear-gradient(135deg,#172e1f 0%,#1a3d28 50%,#172e1f 100%)', border:'1px solid rgba(250,174,43,0.2)', boxShadow:'0 0 60px rgba(250,174,43,0.07),0 0 120px rgba(39,182,122,0.04)'}}>
            <div className="absolute inset-0 opacity-5 rounded-3xl pointer-events-none"
              style={{backgroundImage:'radial-gradient(circle at 70% 50%,#faae2b 0%,transparent 60%)'}} />
            <div className="relative z-10">
              <div className="text-5xl mb-5">🌿</div>
              <h2 className="font-display text-4xl md:text-5xl text-[#f2f7f5] mb-4">
                Ready to measure<br />your impact?
              </h2>
              <p className="text-[#8db89e] text-lg mb-8 max-w-lg mx-auto">
                Your code has a carbon footprint you've never seen before.
                EcoCode makes it visible - and shows you how to reduce it.
              </p>
              <button onClick={() => navigate(user ? '/workspace' : '/auth')}
                className="btn-primary glow-amber text-lg px-10 py-4">
                Start Free Analysis →
              </button>
              <p className="text-[#4d7a60] text-xs mt-4 font-mono">
                Free · Python 3.x · Malaysia SCI Standard · Code never stored
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      <footer className="border-t border-[#234d32]/50 py-8 px-6 text-center">
        <p className="text-[#4d7a60] text-sm font-mono">
          EcoCode · FYP-2 · Alamin Mohaddis Hasan (SUKD2302289) · SEGi University · Supervised by AP Dr. Norriza Hussin
        </p>
      </footer>
    </div>
  )
}
