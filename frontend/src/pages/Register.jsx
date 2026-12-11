import React, { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext.jsx"
import { errorMessage } from "../api/client.js"
import AuthLayout from "../components/AuthLayout.jsx"
import Notice from "../components/Notice.jsx"

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: "", username: "", email: "", password: "" })
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      await register({ ...form, username: form.username.trim(), email: form.email.trim(), fullName: form.fullName.trim() })
      navigate("/projects", { replace: true })
    } catch (err) {
      setError(errorMessage(err, "The account couldn't be created. Try again."))
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Create your account</h2>
        <p>Then start a project or ask a teammate to add you to theirs.</p>

        <Notice>{error}</Notice>

        <div className="field">
          <label className="label" htmlFor="fullName">Full name</label>
          <input id="fullName" className="input" autoComplete="name" value={form.fullName} onChange={set("fullName")} required maxLength={150} autoFocus />
        </div>
        <div className="field">
          <label className="label" htmlFor="reg-username">Username</label>
          <input id="reg-username" className="input" autoComplete="username" value={form.username} onChange={set("username")}
                 required minLength={3} maxLength={50} pattern="[A-Za-z0-9_.\-]+" />
          <span className="hint">3 to 50 characters: letters, digits, dots, dashes or underscores</span>
        </div>
        <div className="field">
          <label className="label" htmlFor="email">Email</label>
          <input id="email" className="input" type="email" autoComplete="email" value={form.email} onChange={set("email")} required />
        </div>
        <div className="field">
          <label className="label" htmlFor="reg-password">Password</label>
          <input id="reg-password" className="input" type="password" autoComplete="new-password" value={form.password}
                 onChange={set("password")} required minLength={8} maxLength={72} />
          <span className="hint">At least 8 characters</span>
        </div>
        <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
          {loading ? "Creating account…" : "Create account"}
        </button>

        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </AuthLayout>
  )
}
