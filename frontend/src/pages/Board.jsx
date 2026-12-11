import React, { useEffect, useState, useCallback, useRef } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import api, { errorMessage } from "../api/client.js"
import TaskCard from "../components/TaskCard.jsx"
import TaskModal from "../components/TaskModal.jsx"
import MembersPanel from "../components/MembersPanel.jsx"
import Notice from "../components/Notice.jsx"
import { useToast } from "../components/Toasts.jsx"
import { useAuth } from "../context/AuthContext.jsx"
import { PRIORITIES, STATUSES, statusLabel } from "../lib/board.js"
import { useFlip, usePolling, useRelativeTime } from "../lib/hooks.js"

const LIVE_INTERVAL_MS = 8000
const HIGHLIGHT_MS = 2600

// Waits until the value has stopped changing for `delay` ms (so search doesn't fire on every key).
function useDebounced(value, delay) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

function LiveIndicator({ lastSync, syncing, offline }) {
  const ago = useRelativeTime(lastSync)
  return (
    <span className={`live${syncing ? " is-syncing" : ""}${offline ? " is-offline" : ""}`}
          title="The board refreshes on its own every few seconds">
      <span className="live-dot" aria-hidden="true" />
      {offline ? "Offline, retrying" : `Live, updated ${ago}`}
    </span>
  )
}

export default function Board() {
  const { projectId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const [project, setProject] = useState(null)
  const [access, setAccess] = useState("loading") // loading | ok | forbidden | missing
  const [members, setMembers] = useState([])
  const [tasks, setTasks] = useState(null)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState("")
  const [priority, setPriority] = useState("")
  const [assigneeId, setAssigneeId] = useState("")
  const [editing, setEditing] = useState(null) // a task, or {} for a new one
  const [showMembers, setShowMembers] = useState(false)
  const [dragged, setDragged] = useState(null)
  const [dropTarget, setDropTarget] = useState(null)
  const [highlight, setHighlight] = useState({ changed: new Set(), entering: new Set() })
  const [lastSync, setLastSync] = useState(null)
  const [syncing, setSyncing] = useState(false)
  const [offline, setOffline] = useState(false)
  const [error, setError] = useState("")
  const debouncedSearch = useDebounced(search.trim(), 250)
  const requestId = useRef(0)
  const known = useRef(null) // id -> version, to spot what other people changed
  const ownEdits = useRef(new Set()) // tasks I just changed: don't flash them back at me
  const baysRef = useRef(null)
  useFlip(baysRef)

  const me = members.find((m) => m.user.id === user?.id)
  const isOwner = me?.role === "OWNER"
  const filtersActive = Boolean(debouncedSearch || priority || assigneeId)

  const loadMembers = useCallback(async () => {
    const { data } = await api.get(`/projects/${projectId}/members`)
    setMembers(data)
  }, [projectId])

  const loadTasks = useCallback(async ({ background = false } = {}) => {
    const params = { projectId, size: 500 }
    if (debouncedSearch) params.search = debouncedSearch
    if (priority) params.priority = priority
    if (assigneeId) params.assigneeId = assigneeId
    const id = ++requestId.current
    if (background) setSyncing(true)
    try {
      const res = await api.get("/tasks", { params })
      if (id !== requestId.current) return // a newer request already answered
      const fresh = res.data

      // Live updates: flash what changed since the last look, slide in what's new.
      if (background && known.current) {
        const changed = new Set(), entering = new Set()
        for (const t of fresh) {
          const before = known.current.get(t.id)
          if (ownEdits.current.has(t.id)) continue
          if (before === undefined) entering.add(t.id)
          else if (before !== t.version) changed.add(t.id)
        }
        if (changed.size || entering.size) {
          setHighlight({ changed, entering })
          setTimeout(() => setHighlight({ changed: new Set(), entering: new Set() }), HIGHLIGHT_MS)
        }
      }
      known.current = new Map(fresh.map((t) => [t.id, t.version]))
      ownEdits.current.clear()

      setTasks(fresh)
      setTotal(Number(res.headers["x-total-count"] ?? fresh.length))
      setLastSync(new Date())
      setOffline(false)
    } catch (err) {
      if (id !== requestId.current) return
      if (background) setOffline(true)
      else setError(errorMessage(err, "Tasks couldn't be loaded."))
    } finally {
      if (background) setSyncing(false)
    }
  }, [projectId, debouncedSearch, priority, assigneeId])

  useEffect(() => {
    setAccess("loading")
    api.get(`/projects/${projectId}`)
      .then(({ data }) => { setProject(data); setAccess("ok"); return loadMembers() })
      .catch((err) => {
        const status = err.response?.status
        if (status === 403) setAccess("forbidden")
        else if (status === 404) setAccess("missing")
        else { setAccess("ok"); setError(errorMessage(err, "The project couldn't be loaded.")) }
      })
  }, [projectId, loadMembers])

  useEffect(() => { if (access === "ok") { known.current = null; loadTasks() } }, [access, loadTasks])

  // Live: pick up teammates' changes. Paused while dragging or editing so nothing jumps under the cursor.
  usePolling(() => {
    if (!dragged && !editing) {
      loadTasks({ background: true })
      loadMembers().catch(() => {})
    }
  }, LIVE_INTERVAL_MS, access === "ok")

  const handleSave = async (payload, taskId) => {
    if (taskId) {
      ownEdits.current.add(taskId)
      await api.patch(`/tasks/${taskId}`, payload)
      toast("Changes saved")
    } else {
      const { data } = await api.post("/tasks", { ...payload, projectId: Number(projectId) })
      ownEdits.current.add(data.id)
      setHighlight({ changed: new Set(), entering: new Set([data.id]) })
      setTimeout(() => setHighlight({ changed: new Set(), entering: new Set() }), HIGHLIGHT_MS)
      toast(`Created ${project?.key}-${data.id}`)
    }
    setEditing(null)
    await loadTasks()
  }

  const handleDelete = async (taskId) => {
    await api.delete(`/tasks/${taskId}`)
    setEditing(null)
    toast("Task deleted")
    await loadTasks()
  }

  // Dropping a strip in another bay changes its status. The move shows immediately and
  // is undone if the server refuses it.
  const moveTask = async (task, status) => {
    if (task.status === status) return
    const before = tasks
    ownEdits.current.add(task.id)
    setTasks((ts) => ts.map((t) => (t.id === task.id ? { ...t, status } : t)))
    try {
      const { data } = await api.patch(`/tasks/${task.id}`, { status, version: task.version })
      setTasks((ts) => ts.map((t) => (t.id === task.id ? data : t)))
      known.current?.set(data.id, data.version)
      toast(`Moved to ${statusLabel(status)}`)
    } catch (err) {
      setTasks(before)
      setError(err.response?.status === 409
        ? `"${task.title}" was just changed by someone else, so it wasn't moved. The board has been refreshed.`
        : errorMessage(err, `"${task.title}" couldn't be moved to ${statusLabel(status)}.`))
      loadTasks()
    }
  }

  if (access === "forbidden" || access === "missing") {
    return (
      <div className="page page-narrow">
        <div className="empty">
          <h3>{access === "forbidden" ? "You're not on this project" : "This project doesn't exist"}</h3>
          <p>{access === "forbidden" ? "Ask the project's owner to add you, then reload this page." : "It may have been removed, or the link is wrong."}</p>
          <Link className="btn btn-primary" to="/projects">Go to your projects</Link>
        </div>
      </div>
    )
  }

  const list = tasks ?? []
  const doneCount = list.filter((t) => t.status === "DONE").length
  const donePct = list.length ? Math.round((doneCount / list.length) * 100) : 0

  return (
    <div className="page">
      <div className="board-head">
        <div className="board-title">
          <Link to="/projects" className="back-link">All projects</Link>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 4 }}>
            <span className="callsign" style={{ fontSize: "var(--fs-lg)", color: "var(--navy)" }}>{project?.key}</span>
            <h1>{project ? project.name : <span className="skeleton" style={{ display: "inline-block", width: 260, height: 30 }} />}</h1>
          </div>
          {!filtersActive && tasks && (
            <div className="board-progress">
              <div className="progress" role="progressbar" aria-valuenow={donePct} aria-valuemin={0} aria-valuemax={100} aria-label="Tasks done">
                <span style={{ width: `${donePct}%` }} />
              </div>
              {doneCount} of {list.length} done
            </div>
          )}
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={() => setShowMembers(true)}>Members ({members.length})</button>
          {isOwner && <Link className="btn btn-secondary" to={`/projects/${projectId}/dashboard`}>Team overview</Link>}
          <button className="btn btn-primary" onClick={() => setEditing({})}>New task</button>
        </div>
      </div>

      <Notice onDismiss={() => setError("")}>{error}</Notice>

      <div className="toolbar" role="search">
        <label className="visually-hidden" htmlFor="search">Search tasks</label>
        <input id="search" className="input" type="search" placeholder="Search titles and descriptions"
               value={search} onChange={(e) => setSearch(e.target.value)} />
        <label className="visually-hidden" htmlFor="f-priority">Priority</label>
        <select id="f-priority" className="select" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="">Any priority</option>
          {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
        <label className="visually-hidden" htmlFor="f-assignee">Assignee</label>
        <select id="f-assignee" className="select" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
          <option value="">Anyone</option>
          {members.map((m) => <option key={m.user.id} value={m.user.id}>{m.user.fullName}</option>)}
        </select>
        {filtersActive && (
          <button className="btn btn-quiet" onClick={() => { setSearch(""); setPriority(""); setAssigneeId("") }}>Clear filters</button>
        )}
        <span className="toolbar-right">
          <span aria-live="polite">
            {total} {total === 1 ? "task" : "tasks"}{filtersActive ? " match" : ""}
            {list.length < total && `, showing ${list.length}`}
          </span>
          {lastSync && <LiveIndicator lastSync={lastSync} syncing={syncing} offline={offline} />}
        </span>
      </div>

      <div className="bays" ref={baysRef}>
        {STATUSES.map((status) => {
          const inBay = list.filter((t) => t.status === status.value)
          const isTarget = dropTarget === status.value && dragged?.status !== status.value
          return (
            <section
              key={status.value}
              className={`bay${isTarget ? " is-drop-target" : ""}`}
              style={{ "--bay-color": status.color }}
              aria-label={`${status.label}, ${inBay.length} tasks`}
              onDragOver={(e) => {
                if (!dragged) return
                e.preventDefault()
                e.dataTransfer.dropEffect = "move"
                if (dropTarget !== status.value) setDropTarget(status.value)
              }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDropTarget(null) }}
              onDrop={(e) => {
                e.preventDefault()
                setDropTarget(null)
                if (dragged) moveTask(dragged, status.value)
                setDragged(null)
              }}
            >
              <h2 className="bay-head">
                <span className="bay-marker" style={{ background: status.color }} aria-hidden="true" />
                {status.label}
                <span key={inBay.length} className="bay-count bump">{inBay.length}</span>
              </h2>
              {isTarget && <div className="drop-slot" aria-hidden="true" />}
              {tasks === null && [0, 1].map((i) => <div key={i} className="skeleton" style={{ height: 78, marginBottom: 8 }} />)}
              {inBay.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  projectKey={project?.key}
                  onOpen={setEditing}
                  dragging={dragged?.id === task.id}
                  entering={highlight.entering.has(task.id)}
                  changed={highlight.changed.has(task.id)}
                  onDragStart={setDragged}
                  onDragEnd={() => { setDragged(null); setDropTarget(null) }}
                />
              ))}
              {tasks !== null && inBay.length === 0 && !isTarget && (
                <p className="bay-empty">
                  {filtersActive ? "Nothing here matches the filters." : status.value === "TODO" ? "New tasks land here." : "Drag a task here."}
                </p>
              )}
            </section>
          )
        })}
      </div>

      {editing && (
        <TaskModal
          task={editing.id ? editing : null}
          projectKey={project?.key}
          members={members}
          canDelete={Boolean(editing.id) && (isOwner || editing.reporter?.id === user?.id)}
          onClose={() => setEditing(null)}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}

      {showMembers && (
        <MembersPanel
          projectId={projectId}
          members={members}
          currentUserId={user?.id}
          isOwner={isOwner}
          onClose={() => setShowMembers(false)}
          onChange={async () => { await loadMembers(); await loadTasks() }}
          onLeft={() => navigate("/projects", { replace: true })}
        />
      )}
    </div>
  )
}
