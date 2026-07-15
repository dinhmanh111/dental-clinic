import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './auth-context'
import { clearToken, getCurrentUser, getStoredUser, getToken, setAuthSession } from '../services/api'

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => getStoredUser())
  const [isLoading, setIsLoading] = useState(Boolean(getToken()))

  useEffect(() => {
    let isMounted = true

    const loadUser = async () => {
      if (!getToken()) {
        setIsLoading(false)
        return
      }

      try {
        const currentUser = await getCurrentUser()

        if (isMounted) {
          setUser(currentUser)
          setAuthSession({ token: getToken(), user: currentUser })
        }
      } catch {
        clearToken()

        if (isMounted) {
          setUser(null)
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void Promise.resolve().then(() => loadUser())

    return () => {
      isMounted = false
    }
  }, [])

  const setSession = useCallback(({ token, user: nextUser }) => {
    setAuthSession({ token, user: nextUser })
    setUser(nextUser)
  }, [])

  const logout = useCallback(() => {
    clearToken()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(getToken() && user),
      setSession,
      logout,
    }),
    [isLoading, logout, setSession, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
