import React from "react"

export default function Notice({ kind = "error", children, onDismiss, action }) {
  if (!children) return null
  return (
    <div className={`notice notice-${kind}`} role={kind === "error" ? "alert" : "status"}>
      <span>{children}</span>
      {action}
      {onDismiss && <button type="button" className="btn btn-quiet" onClick={onDismiss}>Dismiss</button>}
    </div>
  )
}
