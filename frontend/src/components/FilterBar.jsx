import React from "react"
import ColorSelect from "./ColorSelect.jsx"

const STATUSES = [
  { value: "", label: "All statuses" },
  { value: "TODO", label: "To do", color: "#94a3b8" },
  { value: "IN_PROGRESS", label: "In progress", color: "#8b5cf6" },
  { value: "IN_REVIEW", label: "In review", color: "#fbbf24" },
  { value: "DONE", label: "Done", color: "#34d399" }
]
const PRIORITIES = [
  { value: "", label: "All priorities" },
  { value: "LOW", label: "Low", color: "#22d3ee" },
  { value: "MEDIUM", label: "Medium", color: "#fbbf24" },
  { value: "HIGH", label: "High", color: "#fb923c" },
  { value: "URGENT", label: "Urgent", color: "#ec4899" }
]
const ASSIGNEE_PALETTE = ["#8b5cf6", "#22d3ee", "#34d399", "#fb923c", "#ec4899", "#fbbf24"]

export default function FilterBar({ filters, onChange, members, onCreateTask }) {
  const updateValue = (field) => (val) => onChange({ ...filters, [field]: val })

  const assigneeOptions = [
    { value: "", label: "All assignees" },
    ...members.map((m) => ({ value: m.user.id, label: m.user.fullName, color: ASSIGNEE_PALETTE[m.user.id % ASSIGNEE_PALETTE.length] }))
  ]

  return (
    <div style={{ display: "flex", gap: 10, margin: "20px 0", alignItems: "center", flexWrap: "wrap" }}>
      <input className="input-field" placeholder="Search tasks..." value={filters.search} onChange={(e) => onChange({ ...filters, search: e.target.value })} style={{ maxWidth: 220 }} />
      <ColorSelect value={filters.status} onChange={updateValue("status")} options={STATUSES} placeholder="Status" />
      <ColorSelect value={filters.priority} onChange={updateValue("priority")} options={PRIORITIES} placeholder="Priority" />
      <ColorSelect value={filters.assigneeId} onChange={updateValue("assigneeId")} options={assigneeOptions} placeholder="Assignee" />
      <button className="btn-primary" style={{ marginLeft: "auto" }} onClick={onCreateTask}>+ New task</button>
    </div>
  )
}
