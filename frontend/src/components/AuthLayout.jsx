import React, { useEffect, useRef, useState } from "react"
import BrandMark from "./BrandMark.jsx"
import TaskCard from "./TaskCard.jsx"
import { prefersReducedMotion, useFlip } from "../lib/hooks.js"

const BAYS = [
  { key: "TODO", label: "To do" },
  { key: "IN_PROGRESS", label: "In progress" },
  { key: "DONE", label: "Done" }
]

const START = [
  { id: 41, title: "Roll back the 2.3 deploy on staging", status: "IN_PROGRESS", priority: "URGENT", labels: ["deploy"], assignee: { id: 3, fullName: "Ines Haddad" } },
  { id: 38, title: "Add health checks to the API container", status: "TODO", priority: "HIGH", labels: ["docker"], assignee: { id: 1, fullName: "Sam Ortiz" } },
  { id: 35, title: "Cache Maven dependencies in CI", status: "TODO", priority: "MEDIUM", labels: ["ci"], assignee: { id: 5, fullName: "Lea Martin" } },
  { id: 29, title: "Rotate the database password", status: "DONE", priority: "LOW", labels: ["security"], assignee: { id: 2, fullName: "Omar Benali" } }
]
const NEXT = { TODO: "IN_PROGRESS", IN_PROGRESS: "DONE", DONE: "TODO" }

// Sign-in and sign-up share this frame: a small live board on the left, the form on the right.
// Every few seconds one strip moves on to the next bay, the way work does on the real board.
export default function AuthLayout({ children }) {
  const [tasks, setTasks] = useState(START)
  const [moved, setMoved] = useState(null)
  const boardRef = useRef(null)
  useFlip(boardRef)

  useEffect(() => {
    if (prefersReducedMotion()) return
    let turn = 0
    const timer = setInterval(() => {
      const id = START[turn % START.length].id
      turn++
      setMoved(id)
      setTasks((current) => current.map((t) => (t.id === id ? { ...t, status: NEXT[t.status] } : t)))
    }, 2600)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="auth">
      <aside className="auth-side">
        <svg className="auth-radar" viewBox="0 0 620 620" aria-hidden="true">
          {[300, 225, 150, 75].map((r) => <circle key={r} cx="310" cy="310" r={r} fill="none" stroke="#fff" strokeWidth="1.5" />)}
          <line x1="10" y1="310" x2="610" y2="310" stroke="#fff" strokeWidth="1" />
          <line x1="310" y1="10" x2="310" y2="610" stroke="#fff" strokeWidth="1" />
          <g className="sweep">
            <path d="M310 310 L310 10 A300 300 0 0 1 522 98 Z" fill="#f2c230" fillOpacity="0.5" />
          </g>
        </svg>

        <span className="brand"><BrandMark />TaskPilot</span>
        <div>
          <h1>Every task, in its bay.</h1>
          <p>Plan, assign and move your team's work from to do to done on one shared, live board.</p>
          <div className="auth-board" ref={boardRef} aria-hidden="true">
            {BAYS.map((bay) => (
              <div className="auth-bay" key={bay.key}>
                <div className="auth-bay-head">{bay.label}</div>
                {tasks.filter((t) => t.status === bay.key).map((t) => (
                  <div key={t.id} data-flip-id={t.id} style={{ marginBottom: 6 }}>
                    <TaskCard task={t} projectKey="OPS" demo changed={moved === t.id} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <span style={{ fontSize: "var(--fs-sm)", color: "rgba(255,255,255,0.55)" }}>Built for teams that ship.</span>
      </aside>
      <main className="auth-main">{children}</main>
    </div>
  )
}
