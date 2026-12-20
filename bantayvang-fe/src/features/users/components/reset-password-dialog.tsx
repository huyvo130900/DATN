import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { resetPasswordSchema, type ResetPasswordFormData } from '../schemas'
import type { UserDto } from '../types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { X } from 'lucide-react'
import { Dialog, DialogContent, DialogClose, DialogTitle } from '@/components/ui/dialog'

interface ResetPasswordDialogProps {
  open: boolean
  user: UserDto | null
  onClose: () => void
  onSubmit: (userId: number, newPassword: string) => void
  isLoading: boolean
}

export function ResetPasswordDialog({
  open,
  user,
  onClose,
  onSubmit,
  isLoading,
}: ResetPasswordDialogProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ newPassword: '' })
    }
  }, [open, reset])

  if (!open || !user) return null

  const handleFormSubmit = (data: ResetPasswordFormData) => {
    onSubmit(user.id, data.newPassword)
    reset()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !isLoading) onClose() }}>
      <DialogContent className="max-w-sm p-0 gap-0" hideClose>
        <div className="flex items-center justify-between p-4 border-b">
          <DialogTitle className="text-lg font-semibold">Reset mật khẩu</DialogTitle>
          <DialogClose asChild>
            <Button variant="ghost" size="icon">
              <X className="h-4 w-4" />
            </Button>
          </DialogClose>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-4 space-y-4">
          <p className="text-sm text-muted-foreground">
            Đặt lại mật khẩu cho: <strong>{user.fullName || user.username}</strong>
          </p>

          <div className="space-y-1">
            <label className="text-sm font-medium text-foreground">Mật khẩu mới</label>
            <Input
              {...register('newPassword')}
              type="password"
              placeholder="Nhập mật khẩu mới"
              autoComplete="new-password"
            />
            {errors.newPassword ? (
              <p className="text-xs text-destructive">{errors.newPassword.message}</p>
            ) : (
              <p className="text-xs text-muted-foreground">Ít nhất 6 ký tự</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
              Hủy
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Đang lưu...' : 'Đặt lại'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
