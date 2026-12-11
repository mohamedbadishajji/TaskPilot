import React, { useEffect, useState, useCallback, useMemo, useRef } from "react"
import { useParams, Link } from "react-router-dom"
import api, { errorMessage } from "../api/client.js"
import TaskModal from "../components/TaskModal.jsx"
import MemberNotesModal from "../components/MemberNotesModal.jsx"
import Notice from "../components/Notice.jsx"
import Avatar from "../components/Avatar.jsx"
import { useToast } from "../components/Toasts.jsx"
import { CountUp, HBars, Ring, StackBar, TrendChart } from "../components/charts.jsx"
import { PRIORITIES, STATUSES, callsign, formatDue, statusLabel } from "../lib/board.js"
import { completedWeekOverWeek, countBy, dailyFlow, isDueWithin, isOverdue } from "../lib/metrics.js"
import { relativeTime, usePolling, useRelativeTime } from "../lib/hooks.js"

const REFRESH_MS = 15000
const TREND_SERIES = [
  { key: "created", label: "Created", color: "var(--series-created)" },
  { key: "completed", label: "Completed", color: "var(--series-done)" }
]
const statusColor = (s) => STATUSES.find((x) => x.value === s)?.color

function Updated({ at }) {
  const ago = useRelativeTime(at)
  return (
    <span className="live" title="This page refreshes on its own">
      <span className="live-dot" aria-hidden="true" />Live, updated {ago}
    </span>
  )
}

export default function Dashboard() {
  const { projectId } = useParams()
  const toast = useToast()
  const [project, setProject] = useState(null)
  const [members, setMembers] = useState([])
  const [stats, setStats] = useState(null)
  const [tasks, setTasks] = useState([])
  const [updatedAt, setUpdatedAt] = useState(null)
  const [newInFeed, setNewInFeed] = useState(new Set())
  const [error, setError] = useState("")
  const [forbidden, setForbidden] = useState(false)
  const [assignTo, setAssignTo] = useState(null)
  const [notesFor, setNotesFor] = useState(null)
  const seenFeed = useRef(null)

  const load = useCallback(async () => {
    try {
      const [p, s, m, t] = await Promise.all([
        api.get(`/projects/${projectId}`),
        api.get(`/projects/${projectId}/stats`),
        api.get(`/projects/${projectId}/members`),
        api.get("/tasks", { params: { projectId, size: 500 } })
      ])
      // Feed entries that weren't there last time slide in.
      const keys = t.data.map((x) => `${x.id}:${x.version}`)
      if (seenFeed.current) setNewInFeed(new Set(keys.filter((k) => !seenFeed.current.has(k))))
      seenFeed.current = new Set(keys)

      setProject(p.data)
      setStats(s.data)
      setMembers(m.data)
      setTasks(t.data)
      setUpdatedAt(new Date())
    } catch (err) {
      if (err.response?.status === 403) setForbidden(true)
      else setError(errorMessage(err, "The overview couldn't be loaded."))
    }
  }, [projectId])

  useEffect(() => { load() }, [load])
  usePolling(() => { if (!assignTo && !notesFor) load() }, REFRESH_MS, !forbidden)

  const flow = useMemo(() => dailyFlow(tasks, 14), [tasks])
  const week = useMemo(() => completedWeekOverWeek(tasks), [tasks])
  const open = tasks.filter((t) => t.status !== "DONE")
  const overdue = open.filter(isOverdue)
  const upcoming = open.filter((t) => isDueWithin(t, 14) && !isOverdue(t))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const openByPriority = countBy(open, "priority")
  const feed = [...tasks].sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "")).slice(0, 8)

  const handleAssign = async (payload) => {
    const { data } = await api.post("/tasks", { ...payload, projectId: Number(projectId) })
    setAssignTo(null)
    toast(`Created ${callsign(project?.key, data.id)} for ${data.assignee?.fullName ?? "the team"}`)
    await load()
  }

  if (forbidden) {
    return (
      <div className="page page-narrow">
        <div className="empty">
          <h3>Only project owners can see the team overview</h3>
          <p>You can still see and work on every task from the board.</p>
          <Link className="btn btn-primary" to={`/projects/${projectId}`}>Back to the board</Link>
        </div>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="page page-narrow">
        <Notice>{error}</Notice>
        {!error && (
          <div className="overview-grid">
            <div className="skeleton span-5" style={{ height: 230 }} />
            <div className="skeleton span-7" style={{ height: 230 }} />
            <div className="skeleton span-6" style={{ height: 150 }} />
            <div className="skeleton span-6" style={{ height: 150 }} />
          </div>
        )}
      </div>
    )
  }

  const total = stats.totalTasks
  const doneShare = total ? stats.doneCount / total : 0
  const statusSegments = STATUSES.map((s) => ({
    label: s.label, color: s.color,
    value: { TODO: stats.todoCount, IN_PROGRESS: stats.inProgressCount, IN_REVIEW: stats.inReviewCount, DONE: stats.doneCount }[s.value]
  }))
  const weekDelta = week.thisWeek - week.lastWeek

  return (
    <div className="page page-narrow">
      <div className="page-head">
        <div>
          <Link to={`/projects/${projectId}`} className="back-link">Back to the board</Link>
          <h1 style={{ marginTop: 4 }}>{project?.name}: team overview</h1>
        </div>
        {updatedAt && <Updated at={updatedAt} />}
      </div>

      <Notice onDismiss={() => setError("")}>{error}</Notice>

      <div className="overview-grid">
        <section className="panel span-5" aria-labelledby="progress-title">
          <h3 id="progress-title">Progress</h3>
          <p className="panel-sub">Share of all tasks that are done</p>
          <div className="hero-panel">
            <Ring value={doneShare} size={120} stroke={11} label={`${Math.round(doneShare * 100)}% of tasks done`} />
            <div>
              <div className="hero-number"><CountUp value={Math.round(doneShare * 100)} suffix="%" /></div>
              <div className="hero-caption">{stats.doneCount} of {total} tasks done</div>
            </div>
          </div>
          <div className="hero-facts">
            <div><strong><CountUp value={open.length} /></strong><span>Open</span></div>
            <div><strong><CountUp value={stats.inReviewCount} /></strong><span>Waiting for review</span></div>
            <div><strong style={overdue.length ? { color: "var(--danger)" } : undefined}><CountUp value={overdue.length} /></strong><span>Overdue</span></div>
            <div>
              <strong><CountUp value={week.thisWeek} /></strong>
              <span>Done this week{weekDelta !== 0 && ` (${weekDelta > 0 ? "+" : ""}${weekDelta} vs last week)`}</span>
            </div>
          </div>
        </section>

        <section className="panel span-7" aria-labelledby="trend-title" style={{ animationDelay: "60ms" }}>
          <h3 id="trend-title">Created and completed, last 14 days</h3>
          <p className="panel-sub">When the green line stays above the blue one, the backlog is shrinking</p>
          <TrendChart data={flow} series={TREND_SERIES} />
        </section>

        <section className="panel span-6" aria-labelledby="status-title" style={{ animationDelay: "120ms" }}>
          <h3 id="status-title">Where the work is</h3>
          <p className="panel-sub">All {total} tasks by status</p>
          <StackBar segments={statusSegments} label="Tasks by status" />
        </section>

        <section className="panel span-6" aria-labelledby="priority-title" style={{ animationDelay: "180ms" }}>
          <h3 id="priority-title">Open work by priority</h3>
          <p className="panel-sub">{open.length} tasks not done yet</p>
          <HBars rows={PRIORITIES.map((p) => ({ key: p.value, label: p.label, color: p.color, value: openByPriority[p.value] ?? 0 }))} />
        </section>

        <section className="panel span-8" aria-labelledby="team-title" style={{ animationDelay: "240ms", overflowX: "auto" }}>
          <h3 id="team-title">Team</h3>
          <p className="panel-sub">Assigned tasks per person, by status</p>
          <table className="crew">
            <thead>
              <tr>
                <th>Person</th>
                <th className="num">Open</th>
                <th>Workload</th>
                <th className="num">Done</th>
                <th><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {stats.members.map((m, i) => {
                const segments = STATUSES.map((s) => ({
                  label: s.label, color: s.color,
                  value: { TODO: m.todoCount, IN_PROGRESS: m.inProgressCount, IN_REVIEW: m.inReviewCount, DONE: m.doneCount }[s.value]
                }))
                return (
                  <tr key={m.user.id} style={{ animationDelay: `${300 + i * 50}ms` }}>
                    <td>
                      <div className="who">
                        <Avatar user={m.user} size="lg" />
                        <div>
                          <div className="member-name">{m.user.fullName}</div>
                          <div className="member-handle">{m.role === "OWNER" ? "Owner" : "Member"}</div>
                        </div>
                      </div>
                    </td>
                    <td className="num">{m.todoCount + m.inProgressCount + m.inReviewCount}</td>
                    <td><StackBar segments={segments} showLegend={false} label={`${m.user.fullName}'s tasks`} /></td>
                    <td className="num">{m.assignedCount ? `${Math.round(m.completionRate)}%` : "–"}</td>
                    <td>
                      <div className="crew-actions">
                        <button className="btn btn-quiet" onClick={() => setAssignTo(m)}>Assign task</button>
                        <button className="btn btn-quiet" onClick={() => setNotesFor(m)}>Notes</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <div className="legend">
            {STATUSES.map((s) => <span key={s.value}><i style={{ background: s.color }} />{s.label}</span>)}
          </div>
        </section>

        <div className="span-4" style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <section className="panel" aria-labelledby="deadlines-title" style={{ animationDelay: "300ms" }}>
            <h3 id="deadlines-title">Deadlines</h3>
            <p className="panel-sub">Overdue, then due in the next 14 days</p>
            {overdue.length + upcoming.length === 0 ? <p className="hint">No deadlines coming up.</p> : (
              <ul className="deadlines">
                {[...overdue, ...upcoming].slice(0, 6).map((t) => {
                  const due = formatDue(t.dueDate)
                  return (
                    <li key={t.id}>
                      <Avatar user={t.assignee} />
                      <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</span>
                      <span className={`due${due.overdue ? " is-overdue" : ""}`}>{due.text}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="panel" aria-labelledby="activity-title" style={{ animationDelay: "360ms" }}>
            <h3 id="activity-title">Latest activity</h3>
            <p className="panel-sub">Most recently changed tasks</p>
            {feed.length === 0 ? <p className="hint">Nothing has happened yet.</p> : (
              <ul className="feed" aria-live="polite">
                {feed.map((t) => (
                  <li key={`${t.id}:${t.version}`} className={newInFeed.has(`${t.id}:${t.version}`) ? "is-new" : ""}>
                    <span className="status-pill"><i style={{ background: statusColor(t.status) }} />{statusLabel(t.status)}</span>
                    <span className="what" title={t.title}>{t.title}</span>
                    <span className="when">{relativeTime(t.updatedAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {assignTo && (
        <TaskModal
          task={{ assignee: assignTo.user }}
          projectKey={project?.key}
          members={members}
          canDelete={false}
          onClose={() => setAssignTo(null)}
          onSave={handleAssign}
        />
      )}
      {notesFor && <MemberNotesModal projectId={projectId} member={notesFor} onClose={() => setNotesFor(null)} />}
    </div>
  )
}
