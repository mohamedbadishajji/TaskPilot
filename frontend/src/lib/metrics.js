// Numbers derived from a list of tasks, shared by the home page and the team overview.

const DAY = 86400000
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }

export function isOverdue(task) {
  if (!task.dueDate || task.status === "DONE") return false
  return new Date(task.dueDate + "T00:00:00") < startOfDay(new Date())
}

export function isDueWithin(task, days) {
  if (!task.dueDate || task.status === "DONE") return false
  const due = new Date(task.dueDate + "T00:00:00")
  const today = startOfDay(new Date())
  return due >= today && due < new Date(today.getTime() + days * DAY)
}

/** Tasks created and completed on each of the last `days` days (oldest first). */
export function dailyFlow(tasks, days = 14) {
  const today = startOfDay(new Date())
  const buckets = Array.from({ length: days }, (_, i) => {
    const date = new Date(today.getTime() - (days - 1 - i) * DAY)
    return { date, created: 0, completed: 0 }
  })
  const first = buckets[0].date.getTime()
  const indexOf = (iso) => {
    if (!iso) return -1
    const i = Math.floor((startOfDay(iso).getTime() - first) / DAY)
    return i >= 0 && i < days ? i : -1
  }
  for (const t of tasks) {
    const c = indexOf(t.createdAt)
    if (c >= 0) buckets[c].created++
    const d = indexOf(t.completedAt)
    if (d >= 0) buckets[d].completed++
  }
  return buckets
}

export function countBy(tasks, key) {
  return tasks.reduce((acc, t) => { acc[t[key]] = (acc[t[key]] ?? 0) + 1; return acc }, {})
}

/** Completed in the last 7 days, and in the 7 days before that. */
export function completedWeekOverWeek(tasks) {
  const now = Date.now()
  let thisWeek = 0, lastWeek = 0
  for (const t of tasks) {
    if (!t.completedAt) continue
    const age = now - new Date(t.completedAt).getTime()
    if (age < 7 * DAY) thisWeek++
    else if (age < 14 * DAY) lastWeek++
  }
  return { thisWeek, lastWeek }
}
