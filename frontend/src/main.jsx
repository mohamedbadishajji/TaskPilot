import React from "react"
import ReactDOM from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import App from "./App.jsx"
import { AuthProvider } from "./context/AuthContext.jsx"
import { ToastProvider } from "./components/Toasts.jsx"
import { applyTheme, initialTheme } from "./lib/theme.js"
import "./index.css"

applyTheme(initialTheme()) // before the first paint, so dark mode doesn't flash light

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
