import React from "react"

// A radar scope with a slow sweep: the "pilot" in TaskPilot.
export default function BrandMark({ className = "brand-mark" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.2" />
      <circle cx="12" cy="12" r="6" fill="none" stroke="#fff" strokeOpacity="0.25" strokeWidth="1" />
      <g className="sweep">
        <path d="M12 12 L12 1.5 A10.5 10.5 0 0 1 21.1 6.8 Z" fill="#f2c230" fillOpacity="0.55" />
        <line x1="12" y1="12" x2="12" y2="1.5" stroke="#f2c230" strokeWidth="1.5" />
      </g>
      <circle cx="16.5" cy="8" r="1.4" fill="#fff" />
      <circle cx="7.5" cy="15" r="1.1" fill="#fff" fillOpacity="0.8" />
      <circle cx="12" cy="12" r="1.3" fill="#f2c230" />
    </svg>
  )
}
