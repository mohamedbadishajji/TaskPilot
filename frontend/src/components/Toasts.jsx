import React, { createContext, useCallback, useContext, useState } from "react"

const ToastContext = createContext(() => {})

// Short confirmations after an action. Announced politely to screen readers.
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const show = useCallback((text) => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t.slice(-2), { id, text }])
    setTimeout(() => setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x))), 2600)
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2900)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`toast${t.leaving ? " is-leaving" : ""}`}>{t.text}</div>)}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
