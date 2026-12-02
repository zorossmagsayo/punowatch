import { createContext, useContext, useEffect, useState } from 'react'
import { api } from './api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true) // true while we ask the server "who am I?"

  // When the app opens, ask the server if there is already a login session.
  useEffect(() => {
    api.get('auth.php?action=me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setChecking(false))
  }, [])

  async function login(name, password) {
    const data = await api.post('auth.php?action=login', { name, password })
    setUser(data.user)
  }

  async function logout() {
    await api.post('auth.php?action=logout', {})
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, checking, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}