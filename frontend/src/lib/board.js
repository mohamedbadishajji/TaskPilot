// Shared vocabulary for statuses and priorities, so every screen names and colors them the same way.

export const STATUSES = [
  { value: "TODO", label: "To do", color: "var(--s-todo)" },
  { value: "IN_PROGRESS", label: "In progress", color: "var(--s-progress)" },
  { value: "IN_REVIEW", label: "In review", color: "var(--s-review)" },
  { value: "DONE", label: "Done", color: "var(--s-done)" }
]

export const PRIORITIES = [
  { value: "LOW", label: "Low", color: "var(--p-low)" },
  { value: "MEDIUM", label: "Medium", color: "var(--p-medium)" },
  { value: "HIGH", label: "High", color: "var(--p-high)" },
  { value: "URGENT", label: "Urgent", color: "var(--p-urgent)" }
]

export const statusLabel = (value) => STATUSES.find((s) => s.value === value)?.label ?? value
export const priorityLabel = (value) => PRIORITIES.find((p) => p.value === value)?.label ?? value

const AVATAR_COLORS = ["#1e3a5c", "#2e7d57", "#8a4b9c", "#b7591f", "#2f6db3", "#6b5b2e", "#a3324a", "#3d6b73"]
export const avatarColor = (userId) => AVATAR_COLORS[Math.abs(Number(userId) || 0) % AVATAR_COLORS.length]

export function initials(name = "") {
  return name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "?"
}

// "TP-14": the project key plus the task number, like a flight callsign.
export const callsign = (projectKey, taskId) => (projectKey ? `${projectKey}-${taskId}` : `#${taskId}`)

export function formatDue(dateString) {
  if (!dateString) return null
  const due = new Date(dateString + "T00:00:00")
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const days = Math.round((due - today) / 86400000)
  const text =
    days === 0 ? "Due today"
    : days === 1 ? "Due tomorrow"
    : days === -1 ? "Due yesterday"
    : days < 0 ? `${-days} days overdue`
    : `Due ${due.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`
  return { text, overdue: days < 0 }
}
