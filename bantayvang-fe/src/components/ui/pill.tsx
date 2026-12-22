import * as React from 'react'
import { cn } from '@/lib/utils'

export interface PillProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
}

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
