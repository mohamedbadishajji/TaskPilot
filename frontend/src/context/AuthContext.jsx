import React, { createContext, useContext, useState, useCallback } from "react"
import api from "../api/client.js"

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("taskpilot_token"))
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("taskpilot_user")
    return raw ? JSON.parse(raw) : null
  })

  const login = useCallback(async (username, password) => {
    const { data } = await api.post("/auth/login", { username, password })
    localStorage.setItem("taskpilot_token", data.token)
    localStorage.setItem("taskpilot_user", JSON.stringify(data.user))
    setToken(data.token)
    setUser(data.user)
  }, [])

  const register = useCallback(async (payload) => {
    const { data } = await api.post("/auth/register", payload)
    localStorage.setItem("taskpilot_token", data.token)
    localStorage.setItem("taskpilot_user", JSON.stringify(data.user))
    setToken(data.token)
    setUser(data.user)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem("taskpilot_token")
    localStorage.removeItem("taskpilot_user")
    setToken(null)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ token, user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
