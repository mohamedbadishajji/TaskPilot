import React, { useState, useRef, useEffect } from "react"

export default function ColorSelect({ value, onChange, options, placeholder = "Select..." }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  const selected = options.find((o) => String(o.value) === String(value))

  return (
    <div ref={ref} style={{ position: "relative", flex: 1, minWidth: 140 }}>
      <div
        onClick={() => setOpen((v) => !v)}
        style={{
          display: "flex", alignItems: "center", gap: 8,
          background: "rgba(255,255,255,0.04)",
          border: `1px solid ${selected && selected.color ? selected.color + "66" : "var(--border)"}`,
          borderRadius: 10, padding: "10px 12px", cursor: "pointer",
          fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 13,
          color: selected && selected.color ? selected.color : "var(--muted)",
          transition: "border-color 0.15s ease, box-shadow 0.15s ease",
          boxShadow: open ? `0 0 0 3px ${(selected && selected.color ? selected.color : "#8b5cf6")}33` : "none"
        }}
      >
        {selected && selected.color && <span style={{ width: 8, height: 8, borderRadius: "50%", background: selected.color, flexShrink: 0 }} />}
        <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{selected ? selected.label : placeholder}</span>
        <span style={{ fontSize: 10, transform: open ? "rotate(180deg)" : "none", transition: "transform 0.15s ease", color: "var(--muted)" }}>&#9662;</span>
      </div>

      {open && (
        <div className="dropdown-pop" style={{
          position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, zIndex: 20,
          background: "#181530", border: "1px solid var(--border)", borderRadius: 10,
          padding: 6, boxShadow: "0 12px 32px rgba(0,0,0,0.5)", maxHeight: 240, overflowY: "auto"
        }}>
          {options.map((o) => (
            <div
              key={o.value === "" ? "none" : o.value}
              onClick={() => { onChange(o.value); setOpen(false) }}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "8px 10px", borderRadius: 8, cursor: "pointer",
                fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 13,
                color: o.color || "var(--text)",
                background: String(value) === String(o.value) ? (o.color ? o.color + "22" : "rgba(255,255,255,0.06)") : "transparent"
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = o.color ? o.color + "22" : "rgba(255,255,255,0.08)" }}
              onMouseLeave={(e) => { e.currentTarget.style.background = String(value) === String(o.value) ? (o.color ? o.color + "22" : "rgba(255,255,255,0.06)") : "transparent" }}
            >
              {o.color && <span style={{ width: 8, height: 8, borderRadius: "50%", background: o.color, flexShrink: 0 }} />}
              {o.label}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
