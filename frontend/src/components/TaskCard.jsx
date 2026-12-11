import React from "react"
import Avatar from "./Avatar.jsx"
import { callsign, formatDue, priorityLabel } from "../lib/board.js"

// One task as a flight strip: the colored holder on the left is its priority (urgent is hatched).
// Drag it to another bay to change its status, or open it (click / Enter) to edit.
export default function TaskCard({ task, projectKey, projectName, onOpen, onDragStart, onDragEnd,
                                   dragging, entering, changed, demo, style }) {
  const due = task.status !== "DONE" ? formatDue(task.dueDate) : null
  const labels = task.labels ? Array.from(task.labels) : []
  const classes = ["strip"]
  if (dragging) classes.push("is-dragging")
  if (entering) classes.push("is-entering")
  if (changed) classes.push("is-changed")
  if (task.status === "DONE") classes.push("is-done")

  return (
    <button
      type="button"
      className={classes.join(" ")}
      data-flip-id={demo ? undefined : task.id}
      style={style}
      draggable={Boolean(onDragStart)}
      onDragStart={onDragStart ? (e) => {
        e.dataTransfer.effectAllowed = "move"
        e.dataTransfer.setData("text/plain", String(task.id))
        onDragStart(task)
      } : undefined}
      onDragEnd={onDragEnd}
      onClick={demo ? undefined : () => onOpen?.(task)}
      tabIndex={demo ? -1 : undefined}
      aria-label={demo ? undefined : `${task.title}, ${priorityLabel(task.priority)} priority. Open to edit.`}
    >
      <span className={`strip-holder ${task.priority}`} aria-hidden="true" />
      <span className="strip-body">
        <span className="strip-top">
          <span className="callsign">{callsign(projectKey, task.id)}</span>
          {projectName && <span className="strip-project">{projectName}</span>}
          <span className="strip-priority">{priorityLabel(task.priority)}</span>
        </span>
        <span className="strip-title">{task.title}</span>
        <span className="strip-meta">
          {labels.slice(0, 3).map((l) => <span key={l} className="label-chip">{l}</span>)}
          {due && <span className={`strip-due${due.overdue ? " is-overdue" : ""}`}>{due.text}</span>}
          <Avatar user={task.assignee} />
        </span>
      </span>
    </button>
  )
}
