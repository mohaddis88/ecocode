// components/Navbar.jsx - EcoCode v2 Navbar
// Design: amber accent on forest green - no green-on-green blending

import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../hooks/useAuth'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handler)
    return () => window.removeEventListener('scroll', handler)
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/')
    setMenuOpen(false)
  }

  const isActive = (path) => location.pathname === path

  return (
    <motion.nav
      initial={{ y: -72, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#0b1a14]/95 backdrop-blur-xl border-b border-[#234d32]/60 shadow-lg shadow-black/20'
          : 'bg-transparent'
      }`}
    >
      <div className="container mx-auto px-6 h-16 flex items-center justify-between">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-[#faae2b] flex items-center justify-center transition-all group-hover:scale-105 shadow-[0_0_16px_rgba(250,174,43,0.4)]">
            <span className="font-display font-bold text-[#00473e] text-sm tracking-tight">EC</span>
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display font-bold text-[#f2f7f5] text-lg tracking-tight">
              Eco<span className="text-[#faae2b]">Code</span>
            </span>
          </div>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1">
          {user && (
            <>
              <NavLink to="/workspace" active={isActive('/workspace')}>Analyze</NavLink>
              <NavLink to="/history" active={isActive('/history')}>History</NavLink>
              <NavLink to="/profile" active={isActive('/profile')}>Profile</NavLink>
            </>
          )}
        </div>

        {/* Desktop auth */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#172e1f] border border-[#234d32]">
                <div className="w-2 h-2 rounded-full bg-[#27b67a] animate-pulse" />
                <span className="text-[#8db89e] text-sm font-mono">
                  {user.displayName || user.email.split('@')[0]}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-[#8db89e] hover:text-[#fa5246] font-mono text-sm border border-[#234d32] rounded-lg hover:border-[#fa5246]/50 transition-all"
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="btn-primary text-sm py-2.5 px-5 glow-amber"
            >
              Get Started →
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className="md:hidden p-2 text-[#8db89e] hover:text-[#f2f7f5]"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Menu"
        >
          <div className="space-y-1.5">
            <span className={`block w-6 h-0.5 bg-current transition-all ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
            <span className={`block w-6 h-0.5 bg-current transition-all ${menuOpen ? 'opacity-0' : ''}`} />
            <span className={`block w-6 h-0.5 bg-current transition-all ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
          </div>
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-[#112318] border-t border-[#234d32] px-6 py-4 space-y-3"
          >
            {user ? (
              <>
                <MobileNavLink to="/workspace" onClick={() => setMenuOpen(false)}>Analyze</MobileNavLink>
                <MobileNavLink to="/history" onClick={() => setMenuOpen(false)}>History</MobileNavLink>
                <MobileNavLink to="/profile" onClick={() => setMenuOpen(false)}>Profile</MobileNavLink>
                <div className="pt-2 border-t border-[#234d32]">
                  <p className="text-[#8db89e] text-xs font-mono mb-2">{user.email}</p>
                  <button onClick={handleLogout} className="text-[#fa5246] font-mono text-sm">Sign Out</button>
                </div>
              </>
            ) : (
              <Link to="/auth" onClick={() => setMenuOpen(false)}
                className="block btn-primary text-center text-sm">
                Get Started →
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  )
}

function NavLink({ to, children, active }) {
  return (
    <Link
      to={to}
      className={`px-4 py-2 rounded-lg font-mono text-sm transition-all ${
        active
          ? 'bg-[#faae2b]/10 text-[#faae2b] border border-[#faae2b]/20'
          : 'text-[#8db89e] hover:text-[#f2f7f5] hover:bg-[#172e1f]'
      }`}
    >
      {active && <span className="mr-1 text-[#faae2b]">▸</span>}
      {children}
    </Link>
  )
}

function MobileNavLink({ to, children, onClick }) {
  return (
    <Link to={to} onClick={onClick}
      className="block text-[#f2f7f5] font-mono text-base py-2 border-b border-[#234d32]/50">
      {children}
    </Link>
  )
}
