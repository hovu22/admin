import { createContext, useContext, useState, useEffect } from 'react'
import api from '../api'

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    try { return JSON.parse(localStorage.getItem('wa_admin')) } catch { return null }
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('wa_token')
    if (!token) { setLoading(false); return }
    api.get('/auth/me')
      .then(r => { setAdmin(r.data.admin); localStorage.setItem('wa_admin', JSON.stringify(r.data.admin)) })
      .catch(() => { localStorage.removeItem('wa_token'); localStorage.removeItem('wa_admin'); setAdmin(null) })
      .finally(() => setLoading(false))
  }, [])

  const login = (token, adminData) => {
    localStorage.setItem('wa_token', token)
    localStorage.setItem('wa_admin', JSON.stringify(adminData))
    setAdmin(adminData)
  }

  const logout = () => {
    localStorage.removeItem('wa_token')
    localStorage.removeItem('wa_admin')
    setAdmin(null)
  }

  return <AuthCtx.Provider value={{ admin, login, logout, loading }}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
