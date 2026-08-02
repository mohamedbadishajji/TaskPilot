import React, { useEffect, useState } from "react"
import api from "../api/client.js"
import ColorSelect from "./ColorSelect.jsx"

const ASSIGNEE_PALETTE = ["#8b5cf6", "#22d3ee", "#34d399", "#fb923c", "#ec4899", "#fbbf24"]

export default function MembersPanel({ projectId, members, onClose, onChange }) {
  const [allUsers, setAllUsers] = useState([])
  const [selectedUserId, setSelectedUserId] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    api.get("/users").then(({ data }) => setAllUsers(data)).catch(() => setError("Could not load users"))
  }, [])

  const memberUserIds = new Set(members.map((m) => m.user.id))
  const addableUsers = allUsers.filter((u) => !memberUserIds.has(u.id))

  const userOptions = addableUsers.map((u) => ({
    value: u.id,
    label: `${u.fullName} (@${u.username})`,
    color: ASSIGNEE_PALETTE[u.id % ASSIGNEE_PALETTE.length]
  }))

  const handleAdd = async (e) => {
    e.preventDefault()
    setError("")
    if (!selectedUserId) return
    try {
      await api.post(`/projects/${projectId}/members`, { userId: Number(selectedUserId), role: "MEMBER" })
      setSelectedUserId("")
      onChange()
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add member")
    }
  }

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10 }}>
      <div onClick={(e) => e.stopPropagation()} className="glass-card fade-in-up" style={{ padding: 28, width: 380, background: "#14112a" }}>
        <h3 style={{ marginTop: 0 }}>Project members</h3>
        {error && <p style={{ color: "#f472b6", fontSize: 13 }}>{error}</p>}
        <ul style={{ listStyle: "none", padding: 0, margin: "0 0 16px" }}>
          {members.map((m) => (
            <li key={m.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 14 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: ASSIGNEE_PALETTE[m.user.id % ASSIGNEE_PALETTE.length], flexShrink: 0 }} />
                {m.user.fullName} <span style={{ color: "var(--muted)", fontSize: 12 }}>@{m.user.username}</span>
              </span>
              <span className="badge" style={{ background: "rgba(139,92,246,0.15)", color: "#c4b5fd" }}>{m.role}</span>
            </li>
          ))}
        </ul>

        {userOptions.length > 0 ? (
          <form onSubmit={handleAdd} style={{ display: "flex", gap: 8 }}>
            <ColorSelect value={selectedUserId} onChange={setSelectedUserId} options={userOptions} placeholder="Choose a person..." />
            <button type="submit" className="btn-primary">Add</button>
          </form>
        ) : (
          <p style={{ color: "var(--muted)", fontSize: 13 }}>Everyone registered is already a member. Have a teammate register at /register, then reopen this panel.</p>
        )}

        <button className="btn-ghost" style={{ marginTop: 14, width: "100%" }} onClick={onClose}>Close</button>
      </div>
    </div>
  )
}
