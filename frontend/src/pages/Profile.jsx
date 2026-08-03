// pages/Profile.jsx
import { useState } from 'react'
import { motion } from 'framer-motion'
import { sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../firebase/config'
import { useAuth } from '../hooks/useAuth'
import { useNavigate } from 'react-router-dom'

export default function Profile() {
  const { user, logout, updateDisplayName } = useAuth()
  const navigate = useNavigate()

  const [name, setName]           = useState(user?.displayName || '')
  const [nameSaved, setNameSaved] = useState(false)
  const [nameLoading, setNameLoading] = useState(false)
  const [nameError, setNameError] = useState('')

  const [pwSent, setPwSent]       = useState(false)
  const [pwLoading, setPwLoading] = useState(false)

  // -- Save display name ------------------------------------------------
  const handleSaveName = async (e) => {
    e.preventDefault()
    setNameError('')
    if (!name.trim()) { setNameError('Name cannot be empty.'); return }
    if (name.trim().length < 2) { setNameError('Name must be at least 2 characters.'); return }
    setNameLoading(true)
    try {
      await updateDisplayName(name)
      setNameSaved(true)
      setTimeout(() => setNameSaved(false), 3000)
    } catch {
      setNameError('Could not update name. Please try again.')
    } finally {
      setNameLoading(false)
    }
  }

  // -- Send password reset ----------------------------------------------
  const handlePasswordReset = async () => {
    setPwLoading(true)
    try {
      await sendPasswordResetEmail(auth, user.email)
      setPwSent(true)
    } catch {
      // still show sent - don't reveal errors
      setPwSent(true)
    } finally {
      setPwLoading(false)
    }
  }

  // -- Sign out ---------------------------------------------------------
  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  // Initials for the avatar
  const initials = (user?.displayName || user?.email || 'U')
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  const joinedDate = user?.metadata?.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString('en-MY', {
        day: 'numeric', month: 'long', year: 'numeric',
      })
    : '-'

  return (
    <div className="min-h-screen pt-16 px-6 pb-16 relative overflow-hidden">

      {/* Grid background - same as landing page */}
      <div className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(250,174,43,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(250,174,43,0.04) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }} />

      {/* Subtle amber glow top-right */}
      <div className="fixed top-0 right-0 w-96 h-96 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at top right, rgba(250,174,43,0.06) 0%, transparent 70%)',
        }} />

      <div className="relative z-10 max-w-xl mx-auto mt-10">

        {/* -- Avatar + name ------------------------------------------- */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center mb-10">

          {/* Avatar circle */}
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center font-display font-bold text-2xl mb-4"
            style={{
              background: 'rgba(250,174,43,0.12)',
              border: '2px solid rgba(250,174,43,0.3)',
              color: '#faae2b',
              boxShadow: '0 0 30px rgba(250,174,43,0.12)',
            }}>
            {initials}
          </div>

          <h1 className="font-display text-2xl text-[#f2f7f5]">
            {user?.displayName || user?.email?.split('@')[0]}
          </h1>
          <p className="font-mono text-sm mt-1" style={{ color: '#4d7a60' }}>
            {user?.email}
          </p>
          <p className="font-mono text-xs mt-1" style={{ color: '#4d7a60' }}>
            Member since {joinedDate}
          </p>
        </motion.div>

        {/* -- Display Name -------------------------------------------- */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="rounded-2xl p-6 mb-4"
          style={{ background: '#112318', border: '1px solid #234d32' }}>

          <h2 className="font-display text-base text-[#f2f7f5] mb-1">Display Name</h2>
          <p className="font-mono text-xs mb-4" style={{ color: '#4d7a60' }}>
            This is what shows in the top-right corner of the app.
          </p>

          <form onSubmit={handleSaveName} className="flex gap-3">
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your name"
              maxLength={40}
              className="flex-1 rounded-xl px-4 py-3 font-mono text-sm transition-all"
              style={{
                background: '#0b1a14',
                border: '1.5px solid #234d32',
                color: '#f2f7f5',
                outline: 'none',
              }}
              onFocus={e => e.target.style.borderColor = '#faae2b'}
              onBlur={e => e.target.style.borderColor = '#234d32'}
            />
            <button type="submit" disabled={nameLoading}
              className="px-5 py-3 rounded-xl font-display font-bold text-sm transition-all disabled:opacity-40"
              style={{
                background: nameSaved ? '#27b67a' : '#faae2b',
                color: '#00473e',
              }}>
              {nameLoading ? '...' : nameSaved ? '✓ Saved' : 'Save'}
            </button>
          </form>

          {nameError && (
            <p className="font-mono text-xs mt-2" style={{ color: '#fa5246' }}>⚠ {nameError}</p>
          )}
        </motion.div>

        {/* -- Password Reset ------------------------------------------ */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-2xl p-6 mb-4"
          style={{ background: '#112318', border: '1px solid #234d32' }}>

          <h2 className="font-display text-base text-[#f2f7f5] mb-1">Password</h2>
          <p className="font-mono text-xs mb-4" style={{ color: '#4d7a60' }}>
            A reset link will be sent to <span style={{ color: '#8db89e' }}>{user?.email}</span>
          </p>

          {pwSent ? (
            <div className="rounded-xl px-4 py-3 font-mono text-sm"
              style={{ background: 'rgba(39,182,122,0.08)', border: '1px solid rgba(39,182,122,0.2)', color: '#27b67a' }}>
              ✓ Reset email sent - check your inbox and spam folder.
            </div>
          ) : (
            <button onClick={handlePasswordReset} disabled={pwLoading}
              className="btn-ghost text-sm py-2.5 px-5 disabled:opacity-40">
              {pwLoading ? 'Sending...' : 'Send Password Reset Email'}
            </button>
          )}
        </motion.div>

        {/* -- Account Info ------------------------------------------- */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="rounded-2xl p-6 mb-4"
          style={{ background: '#112318', border: '1px solid #234d32' }}>

          <h2 className="font-display text-base text-[#f2f7f5] mb-4">Account</h2>
          <div className="space-y-3">
            {[
              { label: 'Email',    value: user?.email,     mono: true },
              { label: 'User ID',  value: user?.uid?.slice(0, 16) + '...', mono: true },
              { label: 'Joined',   value: joinedDate,      mono: false },
            ].map((item, i) => (
              <div key={i} className="flex justify-between items-center py-2"
                style={{ borderBottom: '1px solid #1a2d1f' }}>
                <span className="font-mono text-xs" style={{ color: '#4d7a60' }}>{item.label}</span>
                <span className={`text-sm ${item.mono ? 'font-mono' : 'font-body'}`}
                  style={{ color: '#8db89e' }}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* -- Sign Out ----------------------------------------------- */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>
          <button onClick={handleLogout}
            className="w-full py-3 rounded-xl font-display font-semibold text-sm transition-all"
            style={{
              background: 'rgba(250,82,70,0.08)',
              border: '1px solid rgba(250,82,70,0.2)',
              color: '#fa5246',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(250,82,70,0.15)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(250,82,70,0.08)'}>
            Sign Out
          </button>
        </motion.div>

      </div>
    </div>
  )
}