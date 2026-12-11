import React, { useState } from "react"
import Dialog from "./Dialog.jsx"
import Notice from "./Notice.jsx"
import { PRIORITIES, STATUSES, callsign } from "../lib/board.js"
import { errorMessage } from "../api/client.js"

// Create or edit a task. onSave(payload, taskId) must return a promise; errors are shown here.
export default function TaskModal({ task, projectKey, members, canDelete, onClose, onSave, onDelete }) {
  const isEdit = Boolean(task?.id)
  const [form, setForm] = useState({
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? "TODO",
    priority: task?.priority ?? "MEDIUM",
    assigneeId: task?.assignee?.id ? String(task.assignee.id) : "",
    dueDate: task?.dueDate ?? "",
    labels: task?.labels ? Array.from(task.labels).join(", ") : ""
  })
  const [saving, setSaving] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [error, setError] = useState("")

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      setError("Give the task a title.")
      return
    }
    const payload = {
      title: form.title.trim(),
      description: form.description,
      status: form.status,
      priority: form.priority,
      labels: form.labels.split(",").map((l) => l.trim()).filter(Boolean)
    }
    if (form.assigneeId) payload.assigneeId = Number(form.assigneeId)
    if (form.dueDate) payload.dueDate = form.dueDate
    if (isEdit) {
      payload.version = task.version // the server refuses the save if someone changed the task meanwhile
      if (!form.assigneeId && task.assignee) payload.clearAssignee = true
      if (!form.dueDate && task.dueDate) payload.clearDueDate = true
    }

    setSaving(true)
    setError("")
    try {
      await onSave(payload, isEdit ? task.id : null)
    } catch (err) {
      setError(err.response?.status === 409
        ? "Someone else changed this task while you were editing. Close it and open it again to see their changes."
        : errorMessage(err, "The task couldn't be saved."))
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    setSaving(true)
    try {
      await onDelete(task.id)
    } catch (err) {
      setError(errorMessage(err, "The task couldn't be deleted."))
      setSaving(false)
      setConfirmingDelete(false)
    }
  }

  const footer = (
    <>
      {isEdit && canDelete && !confirmingDelete && (
        <button type="button" className="btn btn-danger" onClick={() => setConfirmingDelete(true)} disabled={saving}>Delete task</button>
      )}
      {confirmingDelete && (
        <>
          <span style={{ fontSize: "var(--fs-sm)" }}>Delete for everyone?</span>
          <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={saving}>Yes, delete</button>
          <button type="button" className="btn btn-quiet" onClick={() => setConfirmingDelete(false)}>Keep it</button>
        </>
      )}
      <span className="spacer" />
      <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
      <button type="submit" form="task-form" className="btn btn-primary" disabled={saving}>
        {saving ? "Saving…" : isEdit ? "Save changes" : "Create task"}
      </button>
    </>
  )

  return (
    <Dialog
      title={isEdit ? "Edit task" : "New task"}
      titleExtra={isEdit && <span className="callsign">{callsign(projectKey, task.id)}</span>}
      onClose={onClose}
      footer={footer}
      width={560}
    >
      <Notice onDismiss={() => setError("")}>{error}</Notice>
      <form id="task-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label className="label" htmlFor="task-title">Title</label>
          <input id="task-title" className="input" value={form.title} onChange={set("title")} maxLength={255} data-autofocus />
        </div>

        <div className="field">
          <label className="label" htmlFor="task-desc">Description</label>
          <textarea id="task-desc" className="textarea" value={form.description} onChange={set("description")} maxLength={10000} />
        </div>

        <fieldset className="field" style={{ border: 0, padding: 0, margin: "0 0 14px" }}>
          <legend className="label" style={{ marginBottom: 5 }}>Priority</legend>
          <div className="priority-picker">
            {PRIORITIES.map((p) => (
              <label key={p.value}>
                <input type="radio" name="priority" value={p.value} checked={form.priority === p.value} onChange={set("priority")} />
                <span className="priority-swatch" style={{ background: p.color }} aria-hidden="true" />
                {p.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="field-row">
          <div className="field">
            <label className="label" htmlFor="task-status">Status</label>
            <select id="task-status" className="select" value={form.status} onChange={set("status")}>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="task-assignee">Assignee</label>
            <select id="task-assignee" className="select" value={form.assigneeId} onChange={set("assigneeId")}>
              <option value="">Unassigned</option>
              {members.map((m) => <option key={m.user.id} value={m.user.id}>{m.user.fullName}</option>)}
            </select>
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label className="label" htmlFor="task-due">Due date</label>
            <input id="task-due" type="date" className="input" value={form.dueDate} onChange={set("dueDate")} />
          </div>
          <div className="field">
            <label className="label" htmlFor="task-labels">Labels</label>
            <input id="task-labels" className="input" value={form.labels} onChange={set("labels")} placeholder="backend, ci" />
            <span className="hint">Separate labels with commas</span>
          </div>
        </div>

        {isEdit && task.reporter && (
          <p className="task-facts">
            Created by {task.reporter.fullName} on {new Date(task.createdAt).toLocaleDateString()}
            {task.updatedAt && task.updatedAt !== task.createdAt && `, last changed ${new Date(task.updatedAt).toLocaleString()}`}
          </p>
        )}
      </form>
    </Dialog>
  )
}
