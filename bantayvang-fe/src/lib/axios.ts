import axios from 'axios'

const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
})

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

let isRefreshing = false
let failedQueue: Array<{
  resolve: (value: any) => void
  reject: (reason?: any) => void
}> = []

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

const REFRESH_LOCK_KEY = 'token_refresh_lock'
const REFRESH_LOCK_TTL_MS = 10000

function acquireCrossTabRefreshLock(): boolean {
  const existing = localStorage.getItem(REFRESH_LOCK_KEY)
  if (existing && Date.now() - Number(existing) < REFRESH_LOCK_TTL_MS) {
    return false
  }
  localStorage.setItem(REFRESH_LOCK_KEY, Date.now().toString())
  return true
}

function releaseCrossTabRefreshLock() {
  localStorage.removeItem(REFRESH_LOCK_KEY)
}

async function waitForOtherTabRefresh(tokenAtFailureTime: string | null): Promise<string | null> {
  const start = Date.now()
  while (Date.now() - start < REFRESH_LOCK_TTL_MS) {
    await new Promise((r) => setTimeout(r, 150))
    const currentToken = localStorage.getItem('accessToken')
    if (currentToken && currentToken !== tokenAtFailureTime) {
      return currentToken
    }
    if (!localStorage.getItem(REFRESH_LOCK_KEY)) {
      return null
    }
  }
  return null
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          return apiClient(originalRequest)
        })
      }

      const tokenAtFailureTime = localStorage.getItem('accessToken')

      if (!acquireCrossTabRefreshLock()) {
        const newToken = await waitForOtherTabRefresh(tokenAtFailureTime)
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`
          return apiClient(originalRequest)
        }
        window.dispatchEvent(new Event('auth:logout'))
        return Promise.reject(error)
      }

      const currentToken = localStorage.getItem('accessToken')
      if (currentToken && currentToken !== tokenAtFailureTime) {
        releaseCrossTabRefreshLock()
        originalRequest.headers.Authorization = `Bearer ${currentToken}`
        return apiClient(originalRequest)
      }

      isRefreshing = true

      try {
        const refreshToken = localStorage.getItem('refreshToken')
        if (!refreshToken) {
          throw new Error('No refresh token')
        }

        const response = await axios.post('/api/auth/refresh', {
          refreshToken,
        })

        if (response.data.success) {
          const { accessToken, refreshToken: newRefreshToken } = response.data.data
          localStorage.setItem('accessToken', accessToken)
          localStorage.setItem('refreshToken', newRefreshToken)

          processQueue(null, accessToken)

          originalRequest.headers.Authorization = `Bearer ${accessToken}`
          return apiClient(originalRequest)
        } else {
          throw new Error('Refresh failed')
        }
      } catch (refreshError) {
        processQueue(refreshError, null)
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
        window.dispatchEvent(new Event('auth:logout'))
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
        releaseCrossTabRefreshLock()
      }
    }

    return Promise.reject(error)
  }
)

export default apiClient
