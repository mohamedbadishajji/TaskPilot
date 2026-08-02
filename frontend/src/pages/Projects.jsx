import React, { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import api from "../api/client.js"

export default function Projects() {
  const [projects, setProjects] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ key: "", name: "", description: "" })
  const [error, setError] = useState("")

  const load = async () => {
    try {
      const { data } = await api.get("/projects")
      setProjects(data)
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load projects")
    }
  }

  useEffect(() => { load() }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setError("")
    try {
      await api.post("/projects", form)
      setForm({ key: "", name: "", description: "" })
      setShowForm(false)
      load()
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create project")
    }
  }

  return (
    <div style={{ padding: "32px 40px", maxWidth: 900, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 24 }}>Your projects</h2>
        <button className="btn-primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "+ New project"}
        </button>
      </div>

      {error && (
        <div style={{ background: "rgba(236,72,153,0.12)", border: "1px solid rgba(236,72,153,0.3)", color: "#f472b6", padding: "10px 14px", borderRadius: 10, marginBottom: 16, fontSize: 13 }}>
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="glass-card fade-in-up" style={{ padding: 24, marginBottom: 24 }}>
          <input className="input-field" placeholder="Key (e.g. TP)" value={form.key}
                 onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase() })}
                 style={{ marginBottom: 10 }} required />
          <input className="input-field" placeholder="Name" value={form.name}
                 onChange={(e) => setForm({ ...form, name: e.target.value })}
                 style={{ marginBottom: 10 }} required />
          <textarea className="input-field" placeholder="Description" value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    style={{ marginBottom: 14, resize: "vertical" }} rows={3} />
          <button className="btn-primary" type="submit">Create project</button>
        </form>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16 }}>
        {projects.map((p) => (
          <Link key={p.id} to={`/projects/${p.id}`} className="glass-card tilt-card fade-in-up"
                style={{ padding: 20, textDecoration: "none", color: "var(--text)", display: "block" }}>
            <span className="badge" style={{ background: "rgba(139,92,246,0.15)", color: "#c4b5fd" }}>{p.key}</span>
            <h3 style={{ margin: "10px 0 6px", fontSize: 17 }}>{p.name}</h3>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>{p.description}</p>
          </Link>
        ))}
      </div>
      {projects.length === 0 && <p style={{ color: "var(--muted)" }}>No projects yet. Create one to get started.</p>}
    </div>
  )
}
