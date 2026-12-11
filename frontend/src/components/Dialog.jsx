import React, { useEffect, useRef } from "react"

// Modal dialog: closes on Escape or a click outside, moves focus inside when it opens
// and gives it back to whatever opened it when it closes.
export default function Dialog({ title, titleExtra, onClose, children, footer, width }) {
  const ref = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose // latest handler, without re-running the focus effect on every render

  useEffect(() => {
    const previouslyFocused = document.activeElement
    const first = ref.current?.querySelector("[data-autofocus], input, select, textarea, button:not(.dialog-close)")
    ;(first ?? ref.current)?.focus()

    const onKey = (e) => { if (e.key === "Escape") onCloseRef.current() }
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("keydown", onKey)
      previouslyFocused?.focus?.()
    }
  }, [])

  return (
    <div className="backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" ref={ref} tabIndex={-1}
           style={width ? { maxWidth: width } : undefined}>
        <div className="dialog-head">
          {titleExtra}
          <h2 id="dialog-title" style={{ fontSize: "var(--fs-md)" }}>{title}</h2>
          <button type="button" className="btn btn-quiet dialog-close" onClick={onClose}>Close</button>
        </div>
        <div className="dialog-body">{children}</div>
        {footer && <div className="dialog-foot">{footer}</div>}
      </div>
    </div>
  )
}
