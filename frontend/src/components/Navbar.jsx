import React from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext.jsx"

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 40px", borderBottom: "1px solid var(--border)" }}>
      <Link to="/projects" className="gradient-text" style={{ fontWeight: 800, fontSize: 20, textDecoration: "none" }}>TaskPilot</Link>
      {user && (
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: 13, color: "var(--muted)" }}>{user.fullName}</span>
          <button className="btn-ghost" onClick={() => { logout(); navigate("/login") }}>Log out</button>
        </div>
      )}
    </div>
  )
}
