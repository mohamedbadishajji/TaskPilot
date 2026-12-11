import React, { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext.jsx"
import { errorMessage } from "../api/client.js"
import AuthLayout from "../components/AuthLayout.jsx"
import Notice from "../components/Notice.jsx"

export default function Login() {
  const { login, expired } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      await login(username.trim(), password)
      navigate(location.state?.from || "/projects", { replace: true })
    } catch (err) {
      setError(errorMessage(err, "Sign-in failed. Try again."))
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Sign in</h2>
        <p>Welcome back. Pick up where your team left off.</p>

        {expired && !error && <Notice kind="info">Your session ended. Sign in again to continue.</Notice>}
        <Notice>{error}</Notice>

        <div className="field">
          <label className="label" htmlFor="username">Username</label>
          <input id="username" className="input" autoComplete="username" value={username}
                 onChange={(e) => setUsername(e.target.value)} required autoFocus />
        </div>
        <div className="field">
          <label className="label" htmlFor="password">Password</label>
          <input id="password" className="input" type="password" autoComplete="current-password" value={password}
                 onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </button>

        <p className="auth-switch">New to TaskPilot? <Link to="/register">Create an account</Link></p>
      </form>
    </AuthLayout>
  )
}
