import { useEffect } from 'react'
import { HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr'
import { useAppSelector } from '@/app/hooks'
import { toast } from '@/lib/toast'

export function useRealtimeNotifications() {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth)

  useEffect(() => {
    if (!isAuthenticated || !user) return

    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5293'
    const connection = new HubConnectionBuilder()
      .withUrl(`${baseUrl}/hubs/notifications`, {
        accessTokenFactory: () => localStorage.getItem('accessToken') ?? '',
      })
      .withAutomaticReconnect()
      .build()

    async function startConnection() {
      try {
        if (connection.state === HubConnectionState.Disconnected) {
          await connection.start()
        }
      } catch {
        setTimeout(startConnection, 5000)
      }
    }

    connection.on('ReceiveNotification', (notification: Record<string, string>) => {
      toast.notification(notification.title, notification.message, () =>
        window.dispatchEvent(new CustomEvent('notification:click'))
      )

      window.dispatchEvent(new CustomEvent('notification:received', { detail: notification }))
    })

    connection.on('AiGradingDone', (payload: Record<string, unknown>) => {
      window.dispatchEvent(new CustomEvent('ai-grading:done', { detail: payload }))
    })

    startConnection()

    return () => {
      connection.stop()
    }
  }, [isAuthenticated, user])
}
