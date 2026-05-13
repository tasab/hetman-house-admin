import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { adminMe } from '@/api/auth'
import { getToken, removeToken, setToken } from '@/api/client'
import type { AdminUser } from '@/api/auth'

interface AuthState {
  user: AdminUser | null
  isLoading: boolean
}

interface AuthContextValue extends AuthState {
  login: (token: string, user: AdminUser) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, isLoading: true })

  useEffect(() => {
    const token = getToken()
    if (!token) {
      setState({ user: null, isLoading: false })
      return
    }
    adminMe()
      .then((user) => setState({ user, isLoading: false }))
      .catch(() => {
        removeToken()
        setState({ user: null, isLoading: false })
      })
  }, [])

  const login = (token: string, user: AdminUser) => {
    setToken(token)
    setState({ user, isLoading: false })
  }

  const logout = () => {
    removeToken()
    setState({ user: null, isLoading: false })
  }

  return <AuthContext.Provider value={{ ...state, login, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
