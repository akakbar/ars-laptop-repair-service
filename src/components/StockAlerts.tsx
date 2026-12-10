/**
 * StockAlerts — low-stock and healthy-stock indicators (PRD DASH-05).
 */

import { useMemo } from 'react'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import type { Product } from '../types'
import { isHealthyStock, isLowStock } from '../services/productService'
import { Card } from './ui/Card'
import { Badge } from './ui/Badge'

interface StockAlertsProps {
  products: Product[]
}

export default function StockAlerts({ products }: StockAlertsProps) {
  const lowStock = useMemo(() => products.filter(isLowStock), [products])
  const healthyStock = useMemo(
    () => products.filter(isHealthyStock),
    [products],
  )

  return (
    <Card variant="base" className="flex-col">
      <div className="heading-5 text-muted mb-md">Stock Alerts</div>

      {lowStock.length === 0 && healthyStock.length === 0 ? (
        <div className="text-steel text-body-sm py-sm">
          No inventory items yet. Add parts in the Inventory page.
        </div>
      ) : (
        <>
          {lowStock.length > 0 && (
            <div className="mb-md">
              <div
                className="flex items-center gap-sm text-body-sm-medium text-semantic-warning-text mb-sm"
              >
                <AlertTriangle size={15} /> Low Stock ({lowStock.length})
              </div>
              {lowStock.map((p) => (
                <div className="flex items-center justify-between py-sm" style={{ borderBottom: '1px solid var(--color-hairline)' }} key={p.id}>
                  <div>
                    <div className="text-body-sm-medium text-ink">{p.name}</div>
                    <div className="text-xs text-steel">
                      Min alert: {p.min_stock_alert}
                    </div>
                  </div>
                  <Badge variant="orange">{p.stock_level} left</Badge>
                </div>
              ))}
            </div>
          )}

          {healthyStock.length > 0 && (
            <div>
              <div
                className="flex items-center gap-sm text-body-sm-medium text-brand-green-dark mb-sm"
              >
                <CheckCircle2 size={15} /> Healthy Stock ({healthyStock.length})
              </div>
              {healthyStock.slice(0, 4).map((p) => (
                <div className="flex items-center justify-between py-sm" style={{ borderBottom: '1px solid var(--color-hairline)' }} key={p.id}>
                  <div className="text-body-sm-medium text-ink">{p.name}</div>
                  <Badge variant="green">{p.stock_level} in stock</Badge>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </Card>
  )
}
