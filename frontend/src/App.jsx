import React from "react"
import { Routes, Route, Navigate } from "react-router-dom"
import Navbar from "./components/Navbar.jsx"
import Login from "./pages/Login.jsx"
import Register from "./pages/Register.jsx"
import Projects from "./pages/Projects.jsx"
import Board from "./pages/Board.jsx"
import Dashboard from "./pages/Dashboard.jsx"
import ProtectedRoute from "./components/ProtectedRoute.jsx"
import { useAuth } from "./context/AuthContext.jsx"

function Shell({ children }) {
  const { token } = useAuth()
  return (
    <>
      {token && <Navbar />}
      {children}
    </>
  )
}

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/projects" element={<ProtectedRoute><Projects /></ProtectedRoute>} />
        <Route path="/projects/:projectId" element={<ProtectedRoute><Board /></ProtectedRoute>} />
        <Route path="/projects/:projectId/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/" element={<Navigate to="/projects" replace />} />
      </Routes>
    </Shell>
  )
}