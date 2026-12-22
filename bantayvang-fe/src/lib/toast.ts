import { toast as sonnerToast } from 'sonner'

export const toast = {
  success: (message: string) => sonnerToast.success(message),
  error: (message: string) => sonnerToast.error(message),
  info: (message: string) => sonnerToast(message),

  notification: (title: string, message: string, onOpen?: () => void) =>
    sonnerToast(title, {
      description: message,
      duration: 6000,
      action: onOpen ? { label: 'Xem', onClick: onOpen } : undefined,
    }),
}
