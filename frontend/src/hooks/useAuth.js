// hooks/useAuth.js - Firebase Auth State Hook
// Exposes: user, loading, register, login, logout, getToken
// `loading` is true until Firebase has confirmed the auth state on startup.
// History.jsx and other pages depend on this to avoid premature API calls.

import { useState, useEffect } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth'
import { auth } from '../firebase/config'

export function useAuth() {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true) // true until Firebase confirms state

  useEffect(() => {
    // onAuthStateChanged fires once immediately with the current user (or null)
    // Setting loading=false here means all consumers know auth is confirmed
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser)
      setLoading(false)
    })
    return unsubscribe
  }, [])

  const register = (email, password) =>
    createUserWithEmailAndPassword(auth, email, password)

  const login = (email, password) =>
    signInWithEmailAndPassword(auth, email, password)

  const logout = () => signOut(auth)

  const getToken = async () => {
    if (!user) return null
    try {
      return await user.getIdToken()
    } catch {
      return null
    }
  }
  const updateDisplayName = async (name) => {
    if (!user) return
    await updateProfile(user, { displayName: name.trim() })
    await user.reload()
  }

  return { user, loading, register, login, logout, getToken, updateDisplayName }
}
