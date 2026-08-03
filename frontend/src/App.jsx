// App.jsx - EcoCode Root Router
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import Navbar from './components/Navbar'
import Landing from './pages/Landing'
import Auth from './pages/Auth'
import Workspace from './pages/Workspace'
import Dashboard from './pages/Dashboard'
import History from './pages/History'
import Profile from './pages/Profile'

// Redirect to /auth if user is not logged in
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-eco-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-eco-green border-t-transparent rounded-full animate-spin" />
          <span className="text-eco-muted font-mono text-sm animate-pulse">Initializing EcoCode...</span>
        </div>
      </div>
    )
  }

  return user ? children : <Navigate to="/auth" replace />
}

export default function App() {
  return (
    // noise-overlay adds a subtle film grain texture over everything
    <div className="min-h-screen bg-eco-bg noise-overlay">
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/workspace" element={<ProtectedRoute><Workspace /></ProtectedRoute>} />
        <Route path="/dashboard/:id" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        {/* Catch-all: redirect unknown URLs to landing */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
