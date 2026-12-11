import React, { useCallback, useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import api, { errorMessage } from "../api/client.js"
import Notice from "../components/Notice.jsx"
import TaskCard from "../components/TaskCard.jsx"
import { CountUp, Ring, Sparkline } from "../components/charts.jsx"
import { useAuth } from "../context/AuthContext.jsx"
import { useToast } from "../components/Toasts.jsx"
import { usePolling } from "../lib/hooks.js"
import { completedWeekOverWeek, dailyFlow, isDueWithin, isOverdue } from "../lib/metrics.js"

const EMPTY_FORM = { key: "", name: "", description: "" }

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"
}

function Kpi({ value, label, note, noteClass, alert, children, delay }) {
  return (
    <div className={`kpi${alert ? " is-alert" : ""}`} style={delay ? { animationDelay: delay } : undefined}>
      <div className="kpi-value"><CountUp value={value} /></div>
      <div className="kpi-label">{label}</div>
      {note && <div className={`kpi-note ${noteClass ?? ""}`}>{note}</div>}
      {children}
    </div>
  )
}

export default function Projects() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [projects, setProjects] = useState(null)
  const [tasks, setTasks] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    try {
      const [p, t] = await Promise.all([api.get("/projects"), api.get("/tasks", { params: { size: 500 } })])
      setProjects(p.data)
      setTasks(t.data)
    } catch (err) {
      setError(errorMessage(err, "Your projects couldn't be loaded."))
      setProjects((prev) => prev ?? [])
    }
  }, [])

  useEffect(() => { load() }, [load])
  usePolling(load, 20000)

  const projectById = useMemo(() => Object.fromEntries((projects ?? []).map((p) => [p.id, p])), [projects])

  const mine = useMemo(() => tasks
    .filter((t) => t.assignee?.id === user?.id && t.status !== "DONE")
    .sort((a, b) => {
      const ao = isOverdue(a), bo = isOverdue(b)
      if (ao !== bo) return ao ? -1 : 1
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate)
      if (a.dueDate || b.dueDate) return a.dueDate ? -1 : 1
      return ["URGENT", "HIGH", "MEDIUM", "LOW"].indexOf(a.priority) - ["URGENT", "HIGH", "MEDIUM", "LOW"].indexOf(b.priority)
    }), [tasks, user])

  const dueSoon = mine.filter((t) => isDueWithin(t, 7)).length
  const overdue = mine.filter(isOverdue).length
  const myDone = tasks.filter((t) => t.assignee?.id === user?.id)
  const week = completedWeekOverWeek(myDone)
  const spark = dailyFlow(myDone, 14).map((d) => d.completed)
  const weekDelta = week.thisWeek - week.lastWeek

  const perProject = useMemo(() => {
    const out = {}
    for (const t of tasks) {
      const s = (out[t.projectId] ??= { total: 0, done: 0, overdue: 0 })
      s.total++
      if (t.status === "DONE") s.done++
      if (isOverdue(t)) s.overdue++
    }
    return out
  }, [tasks])

  const handleCreate = async (e) => {
    e.preventDefault()
    setError("")
    setSaving(true)
    try {
      const { data } = await api.post("/projects", form)
      toast(`Created ${data.key}`)
      navigate(`/projects/${data.id}`)
    } catch (err) {
      setError(errorMessage(err, "The project couldn't be created."))
      setSaving(false)
    }
  }

  const firstName = user?.fullName?.split(" ")[0] ?? ""
  const summary = projects === null ? "Loading your work…"
    : mine.length === 0 ? "Nothing is assigned to you right now."
    : overdue > 0 ? `You have ${mine.length} open ${mine.length === 1 ? "task" : "tasks"}, and ${overdue} ${overdue === 1 ? "is" : "are"} overdue.`
    : `You have ${mine.length} open ${mine.length === 1 ? "task" : "tasks"}${dueSoon ? `, ${dueSoon} due this week` : ""}.`

  return (
    <div className="page">
      <div className="page-head">
        <div className="greeting">
          <h1>{greeting()}, {firstName}</h1>
          <p aria-live="polite">{summary}</p>
        </div>
        {!showForm && <button className="btn btn-primary" onClick={() => setShowForm(true)}>New project</button>}
      </div>

      <Notice onDismiss={() => setError("")}>{error}</Notice>

      {showForm && (
        <form onSubmit={handleCreate} className="create-panel">
          <h3 style={{ marginBottom: 14 }}>New project</h3>
          <div className="field-row">
            <div className="field">
              <label className="label" htmlFor="p-key">Key</label>
              <input id="p-key" className="input" value={form.key} placeholder="OPS" required minLength={2} maxLength={10}
                     pattern="[A-Za-z0-9]+" autoFocus
                     onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} />
              <span className="hint">Starts every task ID</span>
            </div>
            <div className="field">
              <label className="label" htmlFor="p-name">Name</label>
              <input id="p-name" className="input" value={form.name} placeholder="Platform operations" required maxLength={150}
                     onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="p-desc">Description</label>
            <textarea id="p-desc" className="textarea" value={form.description} maxLength={5000}
                      placeholder="What this project is for, in a sentence or two"
                      onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? "Creating…" : "Create project"}</button>
            <button className="btn btn-secondary" type="button" onClick={() => { setShowForm(false); setForm(EMPTY_FORM) }}>Cancel</button>
          </div>
        </form>
      )}

      {projects === null ? (
        <div className="kpis">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 104 }} />)}</div>
      ) : (
        <div className="kpis">
          <Kpi value={mine.length} label="Assigned to you" note="Open tasks across your projects" />
          <Kpi value={dueSoon} label="Due in the next 7 days" note={dueSoon ? "Plan these first" : "Nothing due this week"} delay="60ms" />
          <Kpi value={overdue} label="Overdue" alert={overdue > 0} note={overdue ? "Past their due date" : "You're on schedule"} delay="120ms" />
          <Kpi value={week.thisWeek} label="Finished this week" delay="180ms"
               note={weekDelta === 0 ? "Same as last week" : `${weekDelta > 0 ? "+" : ""}${weekDelta} vs last week`}
               noteClass={weekDelta > 0 ? "is-up" : weekDelta < 0 ? "is-down" : ""}>
            <Sparkline values={spark} label={`Tasks you finished per day, last 14 days: ${spark.join(", ")}`} />
          </Kpi>
        </div>
      )}

      {projects !== null && projects.length === 0 && !showForm ? (
        <div className="empty">
          <h3>No projects yet</h3>
          <p>Create one to get a board, or ask a teammate to add you to theirs.</p>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>Create your first project</button>
        </div>
      ) : (
        <div className="home-grid">
          <section className="my-work" aria-labelledby="my-work-title">
            <div className="section-title">
              <h2 id="my-work-title">Your open tasks</h2>
              {mine.length > 6 && <span className="hint">Showing the 6 most pressing of {mine.length}</span>}
            </div>
            {projects === null ? [0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 84, marginBottom: 8 }} />)
              : mine.length === 0 ? <div className="empty"><p>When someone assigns you a task, it shows up here.</p></div>
              : mine.slice(0, 6).map((t, i) => {
                const project = projectById[t.projectId]
                return (
                  <TaskCard key={t.id} task={t} projectKey={project?.key} projectName={project?.name}
                            onOpen={() => navigate(`/projects/${t.projectId}`)}
                            style={{ animation: `rise 0.45s var(--ease-out) ${i * 50}ms both`, cursor: "pointer" }} />
                )
              })}
          </section>

          <section aria-labelledby="projects-title">
            <div className="section-title"><h2 id="projects-title">Projects</h2></div>
            <div className="project-list">
              {(projects ?? []).map((p, i) => {
                const s = perProject[p.id] ?? { total: 0, done: 0, overdue: 0 }
                return (
                  <Link key={p.id} to={`/projects/${p.id}`} className="project-tile" style={{ animationDelay: `${i * 50}ms` }}>
                    <div className="project-tile-head">
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <span className="callsign">{p.key}</span>
                        <h3>{p.name}</h3>
                      </div>
                      <Ring value={s.total ? s.done / s.total : 0} size={52} label={`${p.name}: ${s.done} of ${s.total} tasks done`} />
                    </div>
                    {p.description && <p>{p.description}</p>}
                    <div className="project-stats">
                      <span><strong>{s.total - s.done}</strong> open</span>
                      <span><strong>{s.done}</strong> done</span>
                      {s.overdue > 0 && <span className="is-overdue"><strong>{s.overdue}</strong> overdue</span>}
                      <span style={{ marginLeft: "auto" }}>Owner: {p.owner?.fullName}</span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
