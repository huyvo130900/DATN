import { useCallback, useEffect, useState } from 'react'
import { notificationsApi } from './api'

export function useUnreadNotificationCount() {
  const [unreadCount, setUnreadCount] = useState(0)

  const refresh = useCallback(async () => {
    try {
      const res = await notificationsApi.getUnreadCount()
      if (res.data.success && res.data.data != null) {
        setUnreadCount(res.data.data)
      }
    } catch {
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh()
    const interval = setInterval(refresh, 60_000)

    const handleReceived = () => refresh()
    window.addEventListener('notification:received', handleReceived)

    return () => {
      clearInterval(interval)
      window.removeEventListener('notification:received', handleReceived)
    }
  }, [refresh])

  return { unreadCount, setUnreadCount, refresh }
}
