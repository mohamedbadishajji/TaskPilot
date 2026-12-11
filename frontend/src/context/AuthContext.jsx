import React, { createContext, useContext, useState, useCallback, useEffect } from "react"
import api, { TOKEN_KEY, USER_KEY } from "../api/client.js"

const AuthContext = createContext(null)

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState(readStoredUser)
  const [expired, setExpired] = useState(false)

  const store = (data) => {
    localStorage.setItem(TOKEN_KEY, data.token)
    localStorage.setItem(USER_KEY, JSON.stringify(data.user))
    setToken(data.token)
    setUser(data.user)
    setExpired(false)
  }

  const login = useCallback(async (username, password) => {
    const { data } = await api.post("/auth/login", { username, password })
    store(data)
  }, [])

  const register = useCallback(async (payload) => {
    const { data } = await api.post("/auth/register", payload)
    store(data)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setToken(null)
    setUser(null)
  }, [])

  // The API client fires this when the server rejects the stored token.
  useEffect(() => {
    const onSignedOut = () => {
      setToken(null)
      setUser(null)
      setExpired(true)
    }
    window.addEventListener("taskpilot:signed-out", onSignedOut)
    return () => window.removeEventListener("taskpilot:signed-out", onSignedOut)
  }, [])

  return (
    <AuthContext.Provider value={{ token, user, expired, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
