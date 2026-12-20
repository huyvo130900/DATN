import * as React from 'react'
import { cn } from '@/lib/utils'

export interface PillProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
}

/**
 * Nút dạng "pill" cho nhóm lọc chuyển đổi (vd lọc theo khoa) - trước đây copy-paste
 * độc lập ở exams-page.tsx, ky-thi-page.tsx, grading-page.tsx với cùng 1 công thức
 * class dài (dễ lệch nhau khi sửa 1 chỗ quên chỗ khác, như đã từng xảy ra với màu
 * blue-600 còn sót lại ở một vài nơi).
 */
const Pill = React.forwardRef<HTMLButtonElement, PillProps>(
  ({ active, className, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        'px-3 py-1 rounded-full text-xs font-medium border transition-colors',
        active
          ? 'bg-primary text-primary-foreground border-primary'
          : 'bg-background text-muted-foreground border-input hover:border-primary/50 hover:text-primary',
        className
      )}
      {...props}
    />
  )
)
Pill.displayName = 'Pill'

const PillGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex items-center gap-2 flex-wrap', className)} {...props} />
  )
)
PillGroup.displayName = 'PillGroup'

export { Pill, PillGroup }
