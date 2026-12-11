import React from "react"
import { avatarColor, initials } from "../lib/board.js"

export default function Avatar({ user, size, title }) {
  const className = `avatar${size === "lg" ? " avatar-lg" : ""}`
  if (!user) {
    return <span className={`${className} avatar-empty`} title={title ?? "Unassigned"} aria-label="Unassigned">?</span>
  }
  return (
    <span className={className} style={{ background: avatarColor(user.id) }} title={title ?? user.fullName} aria-label={user.fullName}>
      {initials(user.fullName)}
    </span>
  )
}
