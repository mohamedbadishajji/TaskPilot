import React, { useEffect, useState } from "react"
import api, { errorMessage } from "../api/client.js"
import Dialog from "./Dialog.jsx"
import Notice from "./Notice.jsx"
import Avatar from "./Avatar.jsx"

// Owners add and remove people; anyone can leave. The server enforces the same rules.
export default function MembersPanel({ projectId, members, currentUserId, isOwner, onClose, onChange, onLeft }) {
  const [allUsers, setAllUsers] = useState([])
  const [selectedUserId, setSelectedUserId] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!isOwner) return
    api.get("/users").then(({ data }) => setAllUsers(data)).catch((err) => setError(errorMessage(err, "The list of people couldn't be loaded.")))
  }, [isOwner])

  const memberIds = new Set(members.map((m) => m.user.id))
  const addable = allUsers.filter((u) => !memberIds.has(u.id))
  const ownerCount = members.filter((m) => m.role === "OWNER").length

  const run = async (action, fallback) => {
    setBusy(true)
    setError("")
    try {
      await action()
    } catch (err) {
      setError(errorMessage(err, fallback))
    } finally {
      setBusy(false)
    }
  }

  const handleAdd = (e) => {
    e.preventDefault()
    if (!selectedUserId) return
    run(async () => {
      await api.post(`/projects/${projectId}/members`, { userId: Number(selectedUserId), role: "MEMBER" })
      setSelectedUserId("")
      await onChange()
    }, "That person couldn't be added.")
  }

  const handleRemove = (member) => run(async () => {
    await api.delete(`/projects/${projectId}/members/${member.user.id}`)
    if (member.user.id === currentUserId) onLeft()
    else await onChange()
  }, member.user.id === currentUserId ? "You couldn't leave the project." : "That person couldn't be removed.")

  return (
    <Dialog title="Members" onClose={onClose} width={480}>
      <Notice onDismiss={() => setError("")}>{error}</Notice>

      <ul className="member-list">
        {members.map((m) => {
          const isMe = m.user.id === currentUserId
          const lastOwner = m.role === "OWNER" && ownerCount <= 1
          const canRemove = !lastOwner && (isOwner || isMe)
          return (
            <li key={m.id}>
              <Avatar user={m.user} size="lg" />
              <div style={{ minWidth: 0 }}>
                <div className="member-name">{m.user.fullName}{isMe && " (you)"}</div>
                <div className="member-handle">@{m.user.username}</div>
              </div>
              <span className="role">{m.role === "OWNER" ? "Owner" : "Member"}</span>
              {canRemove && (
                <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => handleRemove(m)}>
                  {isMe ? "Leave" : "Remove"}
                </button>
              )}
            </li>
          )
        })}
      </ul>

      {isOwner && (
        addable.length > 0 ? (
          <form onSubmit={handleAdd} style={{ marginBottom: 18 }}>
            <label className="label" htmlFor="add-member" style={{ display: "block", marginBottom: 5 }}>Add someone to this project</label>
            <div className="add-member">
              <select id="add-member" className="select" value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)}>
                <option value="">Choose a person</option>
                {addable.map((u) => <option key={u.id} value={u.id}>{u.fullName} (@{u.username})</option>)}
              </select>
              <button type="submit" className="btn btn-primary" disabled={busy || !selectedUserId}>Add</button>
            </div>
            <p className="hint" style={{ marginTop: 6 }}>Removing someone unassigns their tasks in this project.</p>
          </form>
        ) : (
          <p className="hint" style={{ marginBottom: 18 }}>Everyone with an account is already here. Teammates need to create an account before you can add them.</p>
        )
      )}
    </Dialog>
  )
}
