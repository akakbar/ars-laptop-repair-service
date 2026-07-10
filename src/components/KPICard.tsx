/**
 * KPICard — single dashboard metric tile (PRD DASH-02).
 */

import type { ComponentType } from 'react'
import type { LucideProps } from 'lucide-react'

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
  const variantClass =
    variant === 'default' ? '' : `kpi-card--${variant}`
  return (
    <div className={`kpi-card ${variantClass}`}>
      <div className="kpi-card__icon">
        <Icon />
      </div>
      <div className="kpi-card__label">{label}</div>
      <div className="kpi-card__value">{value}</div>
      {sub && <div className="kpi-card__sub">{sub}</div>}
    </div>
  )
}
