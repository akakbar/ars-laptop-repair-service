/**
 * KPICard — single dashboard metric tile (PRD DASH-02).
 */

import type { ComponentType } from 'react'
import type { LucideProps } from 'lucide-react'
import { Card } from './ui/Card'

interface KPICardProps {
  label: string
  value: string
  sub?: string
  icon: ComponentType<LucideProps>
  variant?: 'default' | 'success' | 'warning' | 'danger'
}

export default function KPICard({
  label,
  value,
  sub,
  icon: Icon,
  variant = 'default',
}: KPICardProps) {
  const variantColors: Record<string, string> = {
    default: 'text-brand-green',
    success: 'text-brand-green',
    warning: 'text-semantic-warning-text',
    danger: 'text-accent-pink',
  }

  return (
    <Card variant="base" className="flex-col gap-xs">
      <div className="flex justify-between items-start gap-xs mb-2" style={{ minHeight: '2.6em' }}>
        <div className="text-body-sm-medium text-muted">{label}</div>
        <Icon size={20} className={variantColors[variant]} />
      </div>
      <div className="heading-3">{value}</div>
      {sub && <div className="text-caption-bold text-stone">{sub}</div>}
    </Card>
  )
}
