import React, { useState } from "react"
import { saveTheme } from "../lib/theme.js"

export default function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || "light")
  const next = theme === "dark" ? "light" : "dark"
  const toggle = () => { saveTheme(next); setTheme(next) }

  return (
    <button type="button" className="btn btn-quiet btn-icon theme-toggle" onClick={toggle}
            aria-label={next === "dark" ? "Switch to the dark theme" : "Switch to the light theme"} title={next === "dark" ? "Dark theme" : "Light theme"}>
      {theme === "dark" ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        </svg>
      )}
    </button>
  )
}
