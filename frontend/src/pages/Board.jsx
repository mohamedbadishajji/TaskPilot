import React, { useEffect, useState, useCallback } from "react"
import { useParams, Link } from "react-router-dom"
import api from "../api/client.js"
import FilterBar from "../components/FilterBar.jsx"
import TaskCard from "../components/TaskCard.jsx"
import TaskModal from "../components/TaskModal.jsx"
import MembersPanel from "../components/MembersPanel.jsx"
import { useAuth } from "../context/AuthContext.jsx"

const STATUSES = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]
const STATUS_ACCENT = { TODO: "#94a3b8", IN_PROGRESS: "#8b5cf6", IN_REVIEW: "#fbbf24", DONE: "#34d399" }

export default function Board() {
  const { projectId } = useParams()
  const { user } = useAuth()
  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [members, setMembers] = useState([])
  const [filters, setFilters] = useState({ status: "", priority: "", assigneeId: "", search: "" })
  const [selectedTask, setSelectedTask] = useState(null)
  const [showNewTask, setShowNewTask] = useState(false)
  const [showMembers, setShowMembers] = useState(false)
  const [error, setError] = useState("")
  const isOwner = members.find((m) => m.user.id === user?.id)?.role === "OWNER"

  const loadMembers = useCallback(async () => {
    const { data } = await api.get(`/projects/${projectId}/members`)
    setMembers(data)
  }, [projectId])

  const loadTasks = useCallback(async () => {
    const params = { projectId, ...filters }
    Object.keys(params).forEach((k) => { if (!params[k]) delete params[k] })
    try {
      const { data } = await api.get("/tasks", { params })
      setTasks(data)
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load tasks")
    }
  }, [projectId, filters])

  useEffect(() => {
    api.get(`/projects/${projectId}`).then(({ data }) => setProject(data))
    loadMembers()
  }, [projectId, loadMembers])

  useEffect(() => { loadTasks() }, [loadTasks])

  const handleSaveTask = async (payload, taskId) => {
    try {
      if (taskId) {
        await api.patch(`/tasks/${taskId}`, payload)
      } else {
        await api.post("/tasks", { ...payload, projectId: Number(projectId) })
      }
      setSelectedTask(null)
      setShowNewTask(false)
      loadTasks()
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save task")
    }
  }

  const handleDelete = async (taskId) => {
    await api.delete(`/tasks/${taskId}`)
    setSelectedTask(null)
    loadTasks()
  }

  const moveTask = async (taskId, status) => {
    await api.patch(`/tasks/${taskId}`, { status })
    loadTasks()
  }

  return (
    <div style={{ padding: "32px 40px" }}>
      <Link to="/projects" style={{ color: "var(--accent)", fontSize: 13, textDecoration: "none" }}>&larr; All projects</Link>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
        <h2 style={{ margin: 0, fontSize: 24 }}>{project ? `${project.key} — ${project.name}` : "Loading..."}</h2>
        <div style={{ display: "flex", gap: 8 }}>
          {isOwner && <Link to={`/projects/${projectId}/dashboard`} className="btn-ghost" style={{ textDecoration: "none" }}>Dashboard</Link>}
          <button className="btn-ghost" onClick={() => setShowMembers(true)}>Members ({members.length})</button>
        </div>
      </div>

      {error && (
        <div style={{ background: "rgba(236,72,153,0.12)", border: "1px solid rgba(236,72,153,0.3)", color: "#f472b6", padding: "10px 14px", borderRadius: 10, marginTop: 12, fontSize: 13 }}>
          {error}
        </div>
      )}

      <FilterBar filters={filters} onChange={setFilters} members={members} onCreateTask={() => setShowNewTask(true)} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
        {STATUSES.map((status) => (
          <div key={status} className="glass-card" style={{ padding: 14, minHeight: 420, borderTop: `3px solid ${STATUS_ACCENT[status]}` }}>
            <h4 style={{ margin: "0 0 12px", fontSize: 12, letterSpacing: "0.05em", color: "var(--muted)", textTransform: "uppercase" }}>
              {status.replace("_", " ")} ({tasks.filter((t) => t.status === status).length})
            </h4>
            {tasks.filter((t) => t.status === status).map((task) => (
              <div key={task.id}>
                <TaskCard task={task} onClick={setSelectedTask} />
                <div style={{ display: "flex", gap: 4, marginTop: -4, marginBottom: 12, flexWrap: "wrap" }}>
                  {STATUSES.filter((s) => s !== status).map((s) => (
                    <button key={s} className="btn-ghost" style={{ fontSize: 10, padding: "3px 8px" }} onClick={() => moveTask(task.id, s)}>
                      &rarr; {s.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      {(selectedTask || showNewTask) && (
        <TaskModal
          task={selectedTask}
          members={members}
          onClose={() => { setSelectedTask(null); setShowNewTask(false) }}
          onSave={handleSaveTask}
          onDelete={handleDelete}
        />
      )}

      {showMembers && (
        <MembersPanel projectId={projectId} members={members} onClose={() => setShowMembers(false)} onChange={loadMembers} />
      )}
    </div>
  )
}