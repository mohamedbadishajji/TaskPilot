import React from "react"
import { Routes, Route, Navigate, Link } from "react-router-dom"
import Navbar from "./components/Navbar.jsx"
import Login from "./pages/Login.jsx"
import Register from "./pages/Register.jsx"
import Projects from "./pages/Projects.jsx"
import Board from "./pages/Board.jsx"
import Dashboard from "./pages/Dashboard.jsx"
import ProtectedRoute from "./components/ProtectedRoute.jsx"
import { useAuth } from "./context/AuthContext.jsx"

function Signed({ children }) {
  return (
    <ProtectedRoute>
      <Navbar />
      <main>{children}</main>
    </ProtectedRoute>
  )
}

function NotFound() {
  return (
    <div className="page page-narrow">
      <div className="empty">
        <h3>This page doesn't exist</h3>
        <p>The link may be old or mistyped.</p>
        <Link className="btn btn-primary" to="/projects">Go to your projects</Link>
      </div>
    </div>
  )
}

export default function App() {
  const { token } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={token ? <Navigate to="/projects" replace /> : <Login />} />
      <Route path="/register" element={token ? <Navigate to="/projects" replace /> : <Register />} />
      <Route path="/projects" element={<Signed><Projects /></Signed>} />
      <Route path="/projects/:projectId" element={<Signed><Board /></Signed>} />
      <Route path="/projects/:projectId/dashboard" element={<Signed><Dashboard /></Signed>} />
      <Route path="/" element={<Navigate to="/projects" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
