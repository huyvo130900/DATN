import { useCallback, useEffect, useState } from 'react'
import { notificationsApi } from './api'

/**
 * Số thông báo chưa đọc, dùng chung cho chuông thông báo ở cả 2 layout.
 *
 * Trước đây header.tsx (Admin/Quản lý khoa) và student-layout.tsx mỗi nơi tự viết lại
 * y hệt: cùng một `loadUnreadCount`, cùng `setInterval(..., 60_000)`, cùng việc nghe
 * event `notification:received` - đúng kiểu trùng lặp vừa được gộp cho sidebar/header.
 *
 * Vẫn giữ poll 60 giây dù đã có SignalR đẩy realtime: nó là lưới an toàn cho lúc hub
 * mất kết nối, và để số đếm khớp lại nếu người dùng đọc thông báo ở tab/thiết bị khác.
 */
export function useUnreadNotificationCount() {
  const [unreadCount, setUnreadCount] = useState(0)

  const refresh = useCallback(async () => {
    try {
      const res = await notificationsApi.getUnreadCount()
      if (res.data.success && res.data.data != null) {
        setUnreadCount(res.data.data)
      }
    } catch {
      // Im lặng: chuông thông báo không đáng làm hỏng trải nghiệm nếu API lỗi tạm thời
    }
  }, [])

  useEffect(() => {
    // refresh() là async: setUnreadCount chỉ chạy SAU khi await API trả về, không phải
    // setState đồng bộ trong effect như rule tưởng. Đây là lần đếm đầu tiên khi chuông mount.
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
