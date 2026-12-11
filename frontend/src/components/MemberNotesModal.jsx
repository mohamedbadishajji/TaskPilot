import React, { useEffect, useState, useCallback } from "react"
import api, { errorMessage } from "../api/client.js"
import Dialog from "./Dialog.jsx"
import Notice from "./Notice.jsx"

// Private notes a project owner keeps about one member. Only owners can see them.
export default function MemberNotesModal({ projectId, member, onClose }) {
  const [notes, setNotes] = useState([])
  const [content, setContent] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const url = `/projects/${projectId}/members/${member.user.id}/notes`

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(url)
      setNotes(data)
    } catch (err) {
      setError(errorMessage(err, "The notes couldn't be loaded."))
    } finally {
      setLoading(false)
    }
  }, [url])

  useEffect(() => { load() }, [load])

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!content.trim()) return
    setSaving(true)
    setError("")
    try {
      await api.post(url, { content })
      setContent("")
      await load()
    } catch (err) {
      setError(errorMessage(err, "The note couldn't be saved."))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog title={`Notes on ${member.user.fullName}`} onClose={onClose} width={480}>
      <Notice onDismiss={() => setError("")}>{error}</Notice>
      <p className="hint" style={{ marginBottom: 10 }}>Only project owners can see these notes.</p>

      {loading ? <p className="hint">Loading notes…</p> : notes.length === 0 ? (
        <p className="hint" style={{ marginBottom: 14 }}>No notes yet. Use them for 1:1 follow-ups or feedback to remember.</p>
      ) : (
        <ul className="note-list">
          {notes.map((n) => (
            <li key={n.id}>
              <div style={{ whiteSpace: "pre-wrap" }}>{n.content}</div>
              <div className="note-by">{n.author.fullName}, {new Date(n.createdAt).toLocaleString()}</div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAdd} style={{ marginBottom: 18 }}>
        <label className="label visually-hidden" htmlFor="note-content">New note</label>
        <textarea id="note-content" className="textarea" placeholder="Write a note" value={content}
                  onChange={(e) => setContent(e.target.value)} maxLength={5000} style={{ marginBottom: 8 }} />
        <button type="submit" className="btn btn-primary" disabled={saving || !content.trim()}>
          {saving ? "Saving…" : "Add note"}
        </button>
      </form>
    </Dialog>
  )
}
