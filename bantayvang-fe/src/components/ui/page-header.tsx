import { cn } from '@/lib/utils'

interface PageHeaderProps {
  title: string
  description?: React.ReactNode
  actions?: React.ReactNode
  className?: string
}

/** Tiêu đề trang dùng chung - thay cho mỗi trang tự viết <h1> lệch cỡ chữ/độ đậm riêng. */
function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {/* BUG FIX: shrink-0 kept this item at its full natural width even when the row had to
          wrap below the title on narrow screens, which stopped its OWN flex-wrap from ever
          kicking in for the buttons inside - they rendered in one uncompressed row and spilled
          off the edge of the viewport instead of wrapping to a second line. */}
      {actions && <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export { PageHeader }
