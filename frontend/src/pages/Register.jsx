
import React, { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext.jsx"
import AnimatedBackground from "../components/AnimatedBackground.jsx"

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: "", email: "", password: "", fullName: "" })
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      await register(form)
      navigate("/projects")
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: "100vh", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <AnimatedBackground />
      <div className="glass-card fade-in-up" style={{ position: "relative", zIndex: 1, width: 380, padding: 40 }}>
        <h1 className="gradient-text" style={{ fontSize: 32, margin: "0 0 4px", fontWeight: 800 }}>TaskPilot</h1>
        <p style={{ color: "var(--muted)", margin: "0 0 28px", fontSize: 14 }}>Create your workspace account</p>

        {error && (
          <div style={{ background: "rgba(236,72,153,0.12)", border: "1px solid rgba(236,72,153,0.3)", color: "#f472b6", padding: "10px 14px", borderRadius: 10, marginBottom: 16, fontSize: 13 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <input className="input-field" placeholder="Full name" value={form.fullName} onChange={update("fullName")} style={{ marginBottom: 12 }} required />
          <input className="input-field" placeholder="Username" value={form.username} onChange={update("username")} style={{ marginBottom: 12 }} required />
          <input className="input-field" placeholder="Email" value={form.email} onChange={update("email")} style={{ marginBottom: 12 }} required />
          <input className="input-field" type="password" placeholder="Password" value={form.password} onChange={update("password")} style={{ marginBottom: 20 }} required minLength={8} />
          <button className="btn-primary" type="submit" disabled={loading} style={{ width: "100%" }}>
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p style={{ marginTop: 20, fontSize: 13, color: "var(--muted)", textAlign: "center" }}>
          Already have an account? <Link to="/login" style={{ color: "var(--accent)" }}>Sign in</Link>
        </p>
      </div>
    </div>
  )
}
