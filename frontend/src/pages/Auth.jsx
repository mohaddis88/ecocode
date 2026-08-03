// pages/Auth.jsx - EcoCode v2 Auth Page
// Design: HappyHues #5 - amber inputs, forest green bg, cream text
// Features: login, register with strength meter, forgot password

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../firebase/config'

function validateEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim()) }
function getRules(pw) {
  return {
    length:    { label:'At least 8 characters',     pass: pw.length >= 8 },
    lower:     { label:'One lowercase letter (a–z)', pass: /[a-z]/.test(pw) },
    upper:     { label:'One uppercase letter (A–Z)', pass: /[A-Z]/.test(pw) },
    number:    { label:'One number (0–9)',           pass: /\d/.test(pw) },
  }
}
function strength(rules) {
  const n = Object.values(rules).filter(r=>r.pass).length
  if(n===0) return {label:'',color:''}
  if(n===1) return {label:'Weak',  color:'#fa5246'}
  if(n===2) return {label:'Fair',  color:'#f4a261'}
  if(n===3) return {label:'Good',  color:'#faae2b'}
  return          {label:'Strong',color:'#27b67a'}
}
function friendlyError(code='') {
  if(code.includes('user-not-found')||code.includes('wrong-password')||code.includes('invalid-credential'))
    return 'Incorrect email or password. Please try again.'
  if(code.includes('email-already-in-use')) return 'An account with this email already exists.'
  if(code.includes('too-many-requests'))    return 'Too many attempts. Please wait a few minutes.'
  if(code.includes('network-request-failed')) return 'Network error. Check your connection.'
  return `Something went wrong (${code || 'unknown'}). Please try again.`
}

export default function Auth() {
  const [tab, setTab]         = useState('login')
  const [email, setEmail]     = useState('')
  const [pw, setPw]           = useState('')
  const [pw2, setPw2]         = useState('')
  const [showPw, setShowPw]   = useState(false)
  const [showPw2, setShowPw2] = useState(false)
  const [emailTouched, setEmailTouched] = useState(false)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const rules     = getRules(pw)
  const allMet    = Object.values(rules).every(r=>r.pass)
  const pwMatch   = pw===pw2
  const emailOk   = validateEmail(email)
  const { label: strLabel, color: strColor } = strength(rules)

  const switchTab = (t) => { setTab(t); setError(''); setSuccess(''); setPw(''); setPw2(''); setEmailTouched(false) }

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setSuccess('')
    if(!emailOk) { setError('Please enter a valid email address.'); return }
    if(tab==='register') {
      if(!allMet) { setError('Please meet all password requirements.'); return }
      if(!pwMatch) { setError('Passwords do not match.'); return }
    }
    setLoading(true)
    try {
      if(tab==='login') await signInWithEmailAndPassword(auth, email.trim(), pw)
      else await createUserWithEmailAndPassword(auth, email.trim(), pw)
      navigate('/workspace')
    } catch(err) { setError(friendlyError(err.code)) }
    finally { setLoading(false) }
  }

  const handleForgot = async (e) => {
    e.preventDefault(); setError(''); setSuccess('')
    if(!emailOk) { setError('Enter the email address on your account.'); return }
    setLoading(true)
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setSuccess(`Reset link sent to ${email.trim()}. Check your inbox and spam folder. Link expires in 1 hour.`)
    } catch { setSuccess(`If an account exists for ${email.trim()}, a reset link has been sent.`) }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen pt-16 flex items-center justify-center px-6 relative">
      {/* Mesh bg */}
      <div className="fixed inset-0 pointer-events-none opacity-40"
        style={{ background:'radial-gradient(ellipse at 20% 50%, rgba(39,182,122,0.06) 0%, transparent 60%), radial-gradient(ellipse at 80% 30%, rgba(10,147,150,0.05) 0%, transparent 60%)' }} />
      {/* Grid */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{ backgroundImage:'linear-gradient(rgba(250,174,43,1) 1px,transparent 1px),linear-gradient(90deg,rgba(250,174,43,1) 1px,transparent 1px)', backgroundSize:'64px 64px' }} />

      <motion.div initial={{opacity:0,y:30}} animate={{opacity:1,y:0}} transition={{duration:0.5}}
        className="w-full max-w-[440px] relative z-10">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-[#faae2b] mx-auto mb-4 flex items-center justify-center"
            style={{boxShadow:'0 0 30px rgba(250,174,43,0.35)'}}>
            <span className="font-display font-bold text-[#00473e] text-2xl">EC</span>
          </div>
          <h1 className="font-display text-3xl text-[#f2f7f5]">
            {tab==='login'?'Welcome Back':tab==='register'?'Join EcoCode':'Reset Password'}
          </h1>
          <p className="text-[#8db89e] text-base mt-2">
            {tab==='login'?'Sign in to continue your green coding journey.':
             tab==='register'?'Create your free account.':
             "Enter your email and we'll send a reset link."}
          </p>
        </div>

        {/* Tab switcher */}
        {tab!=='forgot' && (
          <div className="flex rounded-xl p-1 mb-6" style={{background:'rgba(23,46,31,0.8)',border:'1px solid rgba(250,174,43,0.12)'}}>
            {[{id:'login',label:'Sign In'},{id:'register',label:'Register'}].map(t=>(
              <button key={t.id} onClick={()=>switchTab(t.id)}
                className="flex-1 py-2.5 rounded-lg font-display text-sm font-semibold transition-all"
                style={tab===t.id?{background:'#faae2b',color:'#00473e'}:{color:'#8db89e'}}>
                {t.label}
              </button>
            ))}
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* -- FORGOT ------------------------------ */}
          {tab==='forgot' ? (
            <motion.form key="forgot" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0}}
              onSubmit={handleForgot}
              className="rounded-2xl p-8 space-y-5"
              style={{background:'rgba(23,46,31,0.8)',backdropFilter:'blur(16px)',border:'1px solid rgba(250,174,43,0.12)'}}>

              <div>
                <label className="block font-mono text-xs text-[#8db89e] mb-2 uppercase tracking-wider">Account Email</label>
                <input type="email" value={email} onChange={e=>setEmail(e.target.value.trim())} required
                  placeholder="developer@example.com" autoComplete="email"
                  className="input-base" />
              </div>

              <AnimatePresence>
                {success && <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
                  className="flex items-start gap-2 rounded-xl px-4 py-3"
                  style={{background:'rgba(39,182,122,0.08)',border:'1px solid rgba(39,182,122,0.2)'}}>
                  <span className="text-[#27b67a] shrink-0 mt-0.5">✓</span>
                  <span className="text-[#27b67a] text-sm">{success}</span>
                </motion.div>}
                {error && <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
                  className="flex items-center gap-2 rounded-xl px-4 py-3"
                  style={{background:'rgba(250,82,70,0.08)',border:'1px solid rgba(250,82,70,0.2)'}}>
                  <span className="text-[#fa5246] shrink-0">⚠</span>
                  <span className="text-[#fa5246] text-sm">{error}</span>
                </motion.div>}
              </AnimatePresence>

              <button type="submit" disabled={loading}
                className="btn-primary glow-amber w-full text-base py-3.5 disabled:opacity-40">
                {loading?<span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-[#00473e] border-t-transparent rounded-full animate-spin"/>Sending...
                </span>:'Send Reset Link →'}
              </button>
              <button type="button" onClick={()=>switchTab('login')}
                className="w-full text-center text-[#8db89e] hover:text-[#f2f7f5] font-mono text-sm transition-colors">
                ← Back to Sign In
              </button>
            </motion.form>

          ) : (
          /* -- LOGIN / REGISTER ------------------- */
          <motion.form key={tab} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0}}
            onSubmit={handleSubmit}
            className="rounded-2xl p-8 space-y-5"
            style={{background:'rgba(23,46,31,0.8)',backdropFilter:'blur(16px)',border:'1px solid rgba(250,174,43,0.12)'}}>

            {/* Email */}
            <div>
              <label className="block font-mono text-xs text-[#8db89e] mb-2 uppercase tracking-wider">Email Address</label>
              <input type="email" value={email} onChange={e=>setEmail(e.target.value.trim())}
                onBlur={()=>setEmailTouched(true)} required placeholder="developer@example.com" autoComplete="email"
                className="input-base"
                style={emailTouched&&!emailOk&&email.length>0?{borderColor:'#fa5246',boxShadow:'0 0 0 3px rgba(250,82,70,0.1)'}:{}} />
              {emailTouched&&!emailOk&&email.length>0 && (
                <p className="text-[#fa5246] text-xs font-mono mt-1.5">⚠ Enter a valid email (name@domain.com)</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block font-mono text-xs text-[#8db89e] mb-2 uppercase tracking-wider">
                Password {tab==='register'&&<span className="text-[#4d7a60] normal-case font-normal">(min. 8 chars)</span>}
              </label>
              <div className="relative">
                <input type={showPw?'text':'password'} value={pw} onChange={e=>setPw(e.target.value)} required
                  placeholder="••••••••" autoComplete={tab==='login'?'current-password':'new-password'}
                  className="input-base pr-16" />
                <button type="button" onClick={()=>setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs font-bold transition-colors"
                  style={{color:'#4d7a60'}} onMouseEnter={e=>e.target.style.color='#faae2b'} onMouseLeave={e=>e.target.style.color='#4d7a60'}>
                  {showPw?'HIDE':'SHOW'}
                </button>
              </div>

              {/* Strength meter - register only */}
              <AnimatePresence>
                {tab==='register'&&pw.length>0&&(
                  <motion.div initial={{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} exit={{opacity:0,height:0}}
                    className="mt-3 rounded-xl p-4 space-y-3"
                    style={{background:'rgba(11,26,20,0.8)',border:'1px solid rgba(35,77,50,0.6)'}}>
                    {/* Bar */}
                    <div>
                      <div className="h-1.5 rounded-full mb-1.5" style={{background:'#234d32'}}>
                        <motion.div className="h-full rounded-full transition-all" style={{background:strColor}}
                          animate={{width:`${(Object.values(rules).filter(r=>r.pass).length/4)*100}%`}} transition={{duration:0.3}} />
                      </div>
                      <div className="flex justify-between">
                        <span className="font-mono text-xs font-bold" style={{color:strColor}}>{strLabel}</span>
                        <span className="font-mono text-xs text-[#4d7a60]">{Object.values(rules).filter(r=>r.pass).length}/4 rules</span>
                      </div>
                    </div>
                    {/* Rules */}
                    <div className="grid grid-cols-2 gap-1.5">
                      {Object.entries(rules).map(([k,{label,pass}])=>(
                        <div key={k} className="flex items-center gap-2">
                          <span className="font-mono text-xs transition-colors" style={{color:pass?'#27b67a':'#4d7a60'}}>{pass?'✓':'○'}</span>
                          <span className="text-xs transition-colors" style={{color:pass?'#8db89e':'#4d7a60'}}>{label}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Confirm - register only */}
            <AnimatePresence>
              {tab==='register'&&(
                <motion.div initial={{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} exit={{opacity:0,height:0}}>
                  <label className="block font-mono text-xs text-[#8db89e] mb-2 uppercase tracking-wider">Confirm Password</label>
                  <div className="relative">
                    <input type={showPw2?'text':'password'} value={pw2} onChange={e=>setPw2(e.target.value)} required
                      placeholder="••••••••" autoComplete="new-password"
                      className="input-base pr-16"
                      style={pw2.length>0?{borderColor:pwMatch?'#27b67a':'#fa5246', boxShadow:`0 0 0 3px ${pwMatch?'rgba(39,182,122,0.1)':'rgba(250,82,70,0.1)'}`}:{}} />
                    <button type="button" onClick={()=>setShowPw2(!showPw2)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs font-bold"
                      style={{color:'#4d7a60'}} onMouseEnter={e=>e.target.style.color='#faae2b'} onMouseLeave={e=>e.target.style.color='#4d7a60'}>
                      {showPw2?'HIDE':'SHOW'}
                    </button>
                  </div>
                  {pw2.length>0&&(
                    <p className="text-xs font-mono mt-1.5" style={{color:pwMatch?'#27b67a':'#fa5246'}}>
                      {pwMatch?'✓ Passwords match':'⚠ Passwords do not match'}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Forgot link */}
            {tab==='login'&&(
              <div className="text-right -mt-2">
                <button type="button" onClick={()=>switchTab('forgot')}
                  className="font-mono text-xs transition-colors underline underline-offset-2"
                  style={{color:'#4d7a60'}} onMouseEnter={e=>e.target.style.color='#faae2b'} onMouseLeave={e=>e.target.style.color='#4d7a60'}>
                  Forgot your password?
                </button>
              </div>
            )}

            {/* Error */}
            <AnimatePresence>
              {error&&(
                <motion.div initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0}}
                  className="flex items-center gap-2 rounded-xl px-4 py-3"
                  style={{background:'rgba(250,82,70,0.08)',border:'1px solid rgba(250,82,70,0.2)'}}>
                  <span className="text-[#fa5246] shrink-0">⚠</span>
                  <span className="text-[#fa5246] text-sm">{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit */}
            <button type="submit"
              disabled={loading||(tab==='register'&&(!allMet||!pwMatch))}
              className="btn-primary glow-amber w-full text-base py-3.5 disabled:opacity-40 disabled:cursor-not-allowed">
              {loading
                ?<span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-[#00473e] border-t-transparent rounded-full animate-spin"/>
                  {tab==='login'?'Signing in...':'Creating account...'}
                </span>
                :tab==='login'?'Sign In →':'Create Account →'}
            </button>

            <p className="text-center text-[#4d7a60] text-sm font-mono">
              {tab==='login'?"Don't have an account? ":"Already have an account? "}
              <button type="button" onClick={()=>switchTab(tab==='login'?'register':'login')}
                className="text-[#faae2b] hover:text-[#ffd166] transition-colors underline underline-offset-2">
                {tab==='login'?'Register here':'Sign in here'}
              </button>
            </p>
          </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
