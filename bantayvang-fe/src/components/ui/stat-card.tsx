import { Card } from '@/components/ui/card'

export interface StatCardProps {
  icon: React.ElementType
  label: string
  value: number | string
  sub?: string
  color?: string
  bgColor?: string
}

export function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color = 'text-success',
  bgColor = 'bg-success/10',
}: StatCardProps) {
  return (
    <Card className="p-4 flex flex-row items-start gap-3">
      <div className={`p-2.5 rounded-xl ${bgColor}`}>
        <Icon className={`h-5 w-5 ${color}`} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-foreground mt-0.5">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </Card>
  )
}
