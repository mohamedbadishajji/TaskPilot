import axios from "axios"

export const TOKEN_KEY = "taskpilot_token"
export const USER_KEY = "taskpilot_user"

export const api = axios.create({ baseURL: "/api" })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// An expired or invalid login comes back as 401: sign out and let the app send the user to /login.
// (Login itself also answers 401 for a wrong password, so it's left alone.)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginCall = error.config?.url?.startsWith("/auth/")
    if (error.response?.status === 401 && !isLoginCall) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      window.dispatchEvent(new Event("taskpilot:signed-out"))
    }
    return Promise.reject(error)
  }
)

/** A message that's safe to show the user for a failed request. */
export function errorMessage(err, fallback) {
  if (!err.response) return "Can't reach the server. Check your connection and try again."
  return err.response.data?.message || fallback
}

export default api
