import { toast as sonnerToast } from 'sonner'

/**
 * Bọc qua sonner để nơi gọi gọn và nhất quán (toast.success/error/info), thay cho
 * ~6 nơi trước đây tự dựng `useState<{msg, ok}>` + `setTimeout` riêng lẻ (không xếp
 * chồng được khi có 2 thông báo cùng lúc, mỗi nơi style hơi khác nhau).
 */
export const toast = {
  success: (message: string) => sonnerToast.success(message),
  error: (message: string) => sonnerToast.error(message),
  info: (message: string) => sonnerToast(message),

  /**
   * Thông báo realtime đẩy về từ SignalR.
   *
   * Trước đây hàm này tự dựng DOM bằng `container.innerHTML = \`...${title}...${message}...\``,
   * nội suy thẳng dữ liệu từ server vào HTML mà không escape - đó là chỗ duy nhất trong
   * toàn bộ src/ dùng innerHTML, và là một lỗ XSS thật: admin/quản lý khoa soạn nội dung
   * thông báo, nên một thẻ <img onerror=...> trong tiêu đề sẽ chạy trên máy mọi người nhận.
   * sonner nhận chuỗi như text node nên không còn khả năng đó, đồng thời bỏ được ~70 dòng
   * tự quản lý container/animation/auto-dismiss.
   */
  notification: (title: string, message: string, onOpen?: () => void) =>
    sonnerToast(title, {
      description: message,
      duration: 6000,
      action: onOpen ? { label: 'Xem', onClick: onOpen } : undefined,
    }),
}
