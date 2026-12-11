const KEY = "taskpilot_theme"

export function initialTheme() {
  const saved = localStorage.getItem(KEY)
  if (saved === "light" || saved === "dark") return saved
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0a121c" : "#1e3a5c")
}

export function saveTheme(theme) {
  localStorage.setItem(KEY, theme)
  applyTheme(theme)
}
