import React from "react"
import { Link, NavLink, useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext.jsx"
import Avatar from "./Avatar.jsx"
import BrandMark from "./BrandMark.jsx"
import ThemeToggle from "./ThemeToggle.jsx"

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <header className="topbar">
      <Link to="/projects" className="brand"><BrandMark />TaskPilot</Link>
      <nav className="topbar-nav" aria-label="Main">
        <NavLink to="/projects" end className={({ isActive }) => `topbar-link${isActive ? " is-active" : ""}`}>Home</NavLink>
      </nav>
      {user && (
        <div className="topbar-user">
          <ThemeToggle />
          <Avatar user={user} />
          <span className="who">{user.fullName}</span>
          <button className="btn btn-quiet" onClick={() => { logout(); navigate("/login") }}>Sign out</button>
        </div>
      )}
    </header>
  )
}
