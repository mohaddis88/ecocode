// hooks/useAnalysis.js - API Communication for Code Analysis
import { useState } from 'react'
import { useAuth } from './useAuth'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export function useAnalysis() {
  const { getToken } = useAuth()
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const analyze = async (code, deviceType = 'laptop') => {
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const token = await getToken()
      if (!token) throw new Error('Not authenticated.')

      const response = await fetch(`${API_URL}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ code, device_type: deviceType }),
      })

      if (response.status === 429) {
        throw new Error('Too many requests. Please wait a minute and try again.')
      }
      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.detail || 'Analysis failed. Please try again.')
      }

      const data = await response.json()
      setResult(data)
      return data
    } catch (err) {
      setError(typeof err.message === 'string' ? err.message : JSON.stringify(err.message))
      return null
    } finally {
      setLoading(false)
    }
  }

  const fetchHistory = async () => {
    try {
      const token = await getToken()
      if (!token) return []
      const response = await fetch(`${API_URL}/reports`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) return []
      const data = await response.json()
      return data.reports || []
    } catch {
      return []
    }
  }

  const deleteReport = async (reportId) => {
    try {
      const token = await getToken()
      await fetch(`${API_URL}/reports/${reportId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
    } catch {
      // Silently fail - UI already removes the card optimistically
    }
  }

  return { analyze, fetchHistory, deleteReport, result, loading, error }
}
