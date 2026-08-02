import React, { useState } from "react"
import ColorSelect from "./ColorSelect.jsx"

const STATUSES = [
  { value: "TODO", label: "To do", color: "#94a3b8" },
  { value: "IN_PROGRESS", label: "In progress", color: "#8b5cf6" },
  { value: "IN_REVIEW", label: "In review", color: "#fbbf24" },
  { value: "DONE", label: "Done", color: "#34d399" }
]
const PRIORITIES = [
  { value: "LOW", label: "Low", color: "#22d3ee" },
  { value: "MEDIUM", label: "Medium", color: "#fbbf24" },
  { value: "HIGH", label: "High", color: "#fb923c" },
  { value: "URGENT", label: "Urgent", color: "#ec4899" }
]
const ASSIGNEE_PALETTE = ["#8b5cf6", "#22d3ee", "#34d399", "#fb923c", "#ec4899", "#fbbf24"]

export default function TaskModal({ task, members, onClose, onSave, onDelete }) {
  const isEdit = Boolean(task?.id)
  const [form, setForm] = useState({
    title: task?.title || "",
    description: task?.description || "",
    status: task?.status || "TODO",
    priority: task?.priority || "MEDIUM",
    assigneeId: task?.assignee?.id || "",
    labels: task?.labels ? Array.from(task.labels).join(", ") : ""
  })

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })
  const updateValue = (field) => (val) => setForm({ ...form, [field]: val })

  const assigneeOptions = [
    { value: "", label: "Unassigned", color: "var(--muted)" },
    ...members.map((m, i) => ({ value: m.user.id, label: m.user.fullName, color: ASSIGNEE_PALETTE[m.user.id % ASSIGNEE_PALETTE.length] }))
  ]

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = {
      ...form,
      assigneeId: form.assigneeId || null,
      labels: form.labels.split(",").map((l) => l.trim()).filter(Boolean)
    }
    onSave(payload, isEdit ? task.id : null)
  }

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10 }}>
      <div onClick={(e) => e.stopPropagation()} className="glass-card fade-in-up" style={{ padding: 28, width: 420, background: "#14112a" }}>
        <h3 style={{ marginTop: 0 }}>{isEdit ? "Edit task" : "New task"}</h3>
        <form onSubmit={handleSubmit}>
          <input className="input-field" placeholder="Title" value={form.title} onChange={update("title")} style={{ marginBottom: 10 }} required />
          <textarea className="input-field" placeholder="Description" value={form.description} onChange={update("description")} style={{ marginBottom: 10, resize: "vertical" }} rows={3} />

          {isEdit && (
            <div style={{ marginBottom: 10 }}>
              <ColorSelect value={form.status} onChange={updateValue("status")} options={STATUSES} placeholder="Status" />
            </div>
          )}
          <div style={{ marginBottom: 10 }}>
            <ColorSelect value={form.priority} onChange={updateValue("priority")} options={PRIORITIES} placeholder="Priority" />
          </div>
          <div style={{ marginBottom: 10 }}>
            <ColorSelect value={form.assigneeId} onChange={updateValue("assigneeId")} options={assigneeOptions} placeholder="Assignee" />
          </div>

          <input className="input-field" placeholder="Labels (comma separated)" value={form.labels} onChange={update("labels")} style={{ marginBottom: 4 }} />

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 18 }}>
            <div>
              {isEdit && <button type="button" className="btn-ghost" onClick={() => onDelete(task.id)} style={{ borderColor: "#f472b6", color: "#f472b6" }}>Delete</button>}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn-primary">{isEdit ? "Save changes" : "Create task"}</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
