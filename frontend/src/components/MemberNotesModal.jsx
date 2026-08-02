import React, { useEffect, useState } from "react"
import api from "../api/client.js"

export default function MemberNotesModal({ projectId, member, onClose }) {
  const [notes, setNotes] = useState([])
  const [content, setContent] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await api.get(`/projects/${projectId}/members/${member.user.id}/notes`)
      setNotes(data)
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load notes")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!content.trim()) return
    setError("")
    try {
      await api.post(`/projects/${projectId}/members/${member.user.id}/notes`, { content })
      setContent("")
      load()
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add note")
    }
  }

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10 }}>
      <div onClick={(e) => e.stopPropagation()} className="glass-card fade-in-up" style={{ padding: 28, width: 420, maxHeight: "80vh", display: "flex", flexDirection: "column", background: "#14112a" }}>
        <h3 style={{ marginTop: 0 }}>Notes for {member.user.fullName}</h3>
        {error && <p style={{ color: "#f472b6", fontSize: 13 }}>{error}</p>}

        <div style={{ flex: 1, overflowY: "auto", marginBottom: 14 }}>
          {loading && <p style={{ color: "var(--muted)", fontSize: 13 }}>Loading...</p>}
          {!loading && notes.length === 0 && <p style={{ color: "var(--muted)", fontSize: 13 }}>No notes yet.</p>}
          {notes.map((n) => (
            <div key={n.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontSize: 14, marginBottom: 4 }}>{n.content}</div>
              <div style={{ fontSize: 11, color: "var(--muted)" }}>
                {n.author.fullName} &middot; {new Date(n.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAdd}>
          <textarea className="input-field" placeholder="Write a note..." value={content} onChange={(e) => setContent(e.target.value)} style={{ marginBottom: 8, resize: "vertical" }} rows={3} />
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="btn-ghost" style={{ flex: 1 }} onClick={onClose}>Close</button>
            <button type="submit" className="btn-primary" style={{ flex: 1 }}>Add note</button>
          </div>
        </form>
      </div>
    </div>
  )
}