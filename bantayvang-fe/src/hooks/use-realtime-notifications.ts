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
      // Backend now derives the user from the authenticated JWT (Hub is [Authorize]-guarded)
      // instead of trusting a client-supplied ?userId= query param, which used to let anyone
      // read anyone else's private notifications by just changing the URL.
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
        // Không log ra console ở bản chạy thật - cứ thử lại, withAutomaticReconnect
        // chỉ lo các lần ngắt SAU khi đã kết nối được, không lo lần start đầu tiên.
        setTimeout(startConnection, 5000)
      }
    }

    connection.on('ReceiveNotification', (notification: Record<string, string>) => {
      // 1. Hiện toast qua sonner (trước đây tự dựng DOM bằng innerHTML - xem lib/toast.ts)
      toast.notification(notification.title, notification.message, () =>
        window.dispatchEvent(new CustomEvent('notification:click'))
      )

      // 2. Phát event toàn cục để các trang tự làm mới state
      window.dispatchEvent(new CustomEvent('notification:received', { detail: notification }))
    })

    // AI cham tu luan xong 1 cau -> phat custom event de trang cham hang loat cap nhat ngay,
    // khong can cho polling. Backend ban su kien nay qua Clients.All trong AiGradingWorker.
    connection.on('AiGradingDone', (payload: Record<string, unknown>) => {
      window.dispatchEvent(new CustomEvent('ai-grading:done', { detail: payload }))
    })

    startConnection()

    return () => {
      connection.stop()
    }
  }, [isAuthenticated, user])
}
