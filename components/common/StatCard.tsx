'use client'

import { Card, CardContent } from '@/components/ui/card'
import type { LucideIcon } from 'lucide-react'

interface StatCardProps {
  icon: LucideIcon
  iconBgColor?: string
  iconColor?: string
  value: string | number
  label: string
}

export function StatCard({
  icon: Icon,
  iconBgColor = 'bg-primary-light',
  iconColor = 'text-primary',
  value,
  label,
}: StatCardProps) {
  return (
    <Card className="card-rounded border-0 shadow-sm">
      <CardContent className="pt-5 pb-5">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-2xl ${iconBgColor} flex items-center justify-center`}>
            <Icon className={`w-6 h-6 ${iconColor}`} />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 tracking-tight">{value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{label}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
