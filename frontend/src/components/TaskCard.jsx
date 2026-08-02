import React from "react"

export default function TaskCard({ task, onClick }) {
  return (
    <div onClick={() => onClick(task)} className="glass-card tilt-card"
         style={{ padding: 12, marginBottom: 10, cursor: "pointer" }}>
      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 8 }}>{task.title}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
        <span style={{ fontSize: 12, color: "var(--muted)" }}>{task.assignee ? task.assignee.fullName : "Unassigned"}</span>
      </div>
    </div>
  )
}
