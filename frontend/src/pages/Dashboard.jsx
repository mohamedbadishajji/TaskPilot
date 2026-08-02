import React, { useEffect, useState, useCallback } from "react"
import { useParams, Link } from "react-router-dom"
import api from "../api/client.js"
import TaskModal from "../components/TaskModal.jsx"
import MemberNotesModal from "../components/MemberNotesModal.jsx"

const STATUS_COLORS = { TODO: "#94a3b8", IN_PROGRESS: "#8b5cf6", IN_REVIEW: "#fbbf24", DONE: "#34d399" }
const PRIORITY_COLORS = { LOW: "#22d3ee", MEDIUM: "#fbbf24", HIGH: "#fb923c", URGENT: "#ec4899" }
const ASSIGNEE_PALETTE = ["#8b5cf6", "#22d3ee", "#34d399", "#fb923c", "#ec4899", "#fbbf24"]

function StatBar({ segments, total }) {
  if (!total) return <div style={{ height: 10, borderRadius: 6, background: "rgba(255,255,255,0.06)" }} />
  return (
    <div style={{ display: "flex", height: 10, borderRadius: 6, overflow: "hidden" }}>
      {segments.map((s) => s.value > 0 && (
        <div key={s.label} title={`${s.label}: ${s.value}`} style={{ width: `${(s.value / total) * 100}%`, background: s.color }} />
      ))}
    </div>
  )
}

export default function Dashboard() {
  const { projectId } = useParams()
  const [project, setProject] = useState(null)
  const [stats, setStats] = useState(null)
  const [error, setError] = useState("")
  const [forbidden, setForbidden] = useState(false)
  const [assignTarget, setAssignTarget] = useState(null)
  const [notesTarget, setNotesTarget] = useState(null)

  const load = useCallback(async () => {
    try {
      const [{ data: proj }, { data: s }] = await Promise.all([
        api.get(`/projects/${projectId}`),
        api.get(`/projects/${projectId}/stats`)
      ])
      setProject(proj)
      setStats(s)
    } catch (err) {
      if (err.response?.status === 403) setForbidden(true)
      else setError(err.response?.data?.message || "Failed to load dashboard")
    }
  }, [projectId])

  useEffect(() => { load() }, [load])

  const handleAssignSave = async (payload) => {
    try {
      await api.post("/tasks", { ...payload, projectId: Number(projectId) })
      setAssignTarget(null)
      load()
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create task")
    }
  }

  if (forbidden) {
    return (
      <div style={{ padding: 40 }}>
        <p style={{ color: "#f472b6" }}>Only the project owner can view this dashboard.</p>
        <Link to={`/projects/${projectId}`} style={{ color: "var(--accent)" }}>&larr; Back to board</Link>
      </div>
    )
  }

  if (!stats) return <div style={{ padding: 40, color: "var(--muted)" }}>Loading dashboard...</div>

  const statusSegments = [
    { label: "To do", value: stats.todoCount, color: STATUS_COLORS.TODO },
    { label: "In progress", value: stats.inProgressCount, color: STATUS_COLORS.IN_PROGRESS },
    { label: "In review", value: stats.inReviewCount, color: STATUS_COLORS.IN_REVIEW },
    { label: "Done", value: stats.doneCount, color: STATUS_COLORS.DONE }
  ]
  const prioritySegments = [
    { label: "Low", value: stats.lowCount, color: PRIORITY_COLORS.LOW },
    { label: "Medium", value: stats.mediumCount, color: PRIORITY_COLORS.MEDIUM },
    { label: "High", value: stats.highCount, color: PRIORITY_COLORS.HIGH },
    { label: "Urgent", value: stats.urgentCount, color: PRIORITY_COLORS.URGENT }
  ]

  return (
    <div style={{ padding: "32px 40px", maxWidth: 1000, margin: "0 auto" }}>
      <Link to={`/projects/${projectId}`} style={{ color: "var(--accent)", fontSize: 13, textDecoration: "none" }}>&larr; Back to board</Link>
      <h2 style={{ margin: "6px 0 24px" }}>{project ? `${project.key} dashboard` : "Dashboard"}</h2>

      {error && <div style={{ background: "rgba(236,72,153,0.12)", border: "1px solid rgba(236,72,153,0.3)", color: "#f472b6", padding: "10px 14px", borderRadius: 10, marginBottom: 16, fontSize: 13 }}>{error}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginBottom: 28 }}>
        {[
          { label: "Total", value: stats.totalTasks, color: "var(--text)" },
          { label: "To do", value: stats.todoCount, color: STATUS_COLORS.TODO },
          { label: "In progress", value: stats.inProgressCount, color: STATUS_COLORS.IN_PROGRESS },
          { label: "In review", value: stats.inReviewCount, color: STATUS_COLORS.IN_REVIEW },
          { label: "Done", value: stats.doneCount, color: STATUS_COLORS.DONE }
        ].map((c) => (
          <div key={c.label} className="glass-card" style={{ padding: 16, textAlign: "center" }}>
            <div style={{ fontSize: 26, fontWeight: 700, color: c.color, fontFamily: "'Space Grotesk', sans-serif" }}>{c.value}</div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>{c.label}</div>
          </div>
        ))}
      </div>

      <div className="glass-card" style={{ padding: 20, marginBottom: 16 }}>
        <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 8 }}>Tasks by status</div>
        <StatBar segments={statusSegments} total={stats.totalTasks} />
      </div>
      <div className="glass-card" style={{ padding: 20, marginBottom: 28 }}>
        <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 8 }}>Tasks by priority</div>
        <StatBar segments={prioritySegments} total={stats.totalTasks} />
      </div>

      <h3 style={{ marginBottom: 12 }}>Team</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
        {stats.members.map((m) => {
          const color = ASSIGNEE_PALETTE[m.user.id % ASSIGNEE_PALETTE.length]
          const memberSegments = [
            { label: "To do", value: m.todoCount, color: STATUS_COLORS.TODO },
            { label: "In progress", value: m.inProgressCount, color: STATUS_COLORS.IN_PROGRESS },
            { label: "In review", value: m.inReviewCount, color: STATUS_COLORS.IN_REVIEW },
            { label: "Done", value: m.doneCount, color: STATUS_COLORS.DONE }
          ]
          return (
            <div key={m.user.id} className="glass-card tilt-card" style={{ padding: 18 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: "50%", background: color, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif", color: "#0a0812", flexShrink: 0 }}>
                  {m.user.fullName.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.user.fullName}</div>
                  <span className="badge" style={{ background: "rgba(139,92,246,0.15)", color: "#c4b5fd" }}>{m.role}</span>
                </div>
              </div>

              <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>
                {m.assignedCount} assigned &middot; {m.completionRate}% done
              </div>
              <StatBar segments={memberSegments} total={m.assignedCount} />

              <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                <button className="btn-ghost" style={{ flex: 1, fontSize: 12 }} onClick={() => setAssignTarget(m)}>Assign task</button>
                <button className="btn-ghost" style={{ flex: 1, fontSize: 12 }} onClick={() => setNotesTarget(m)}>Notes</button>
              </div>
            </div>
          )
        })}
      </div>

      {assignTarget && (
        <TaskModal
          task={{ assignee: { id: assignTarget.user.id } }}
          members={stats.members}
          onClose={() => setAssignTarget(null)}
          onSave={handleAssignSave}
          onDelete={() => {}}
        />
      )}

      {notesTarget && (
        <MemberNotesModal
          projectId={projectId}
          member={notesTarget}
          onClose={() => setNotesTarget(null)}
        />
      )}
    </div>
  )
}