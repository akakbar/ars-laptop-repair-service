/**
 * StockAlerts — low-stock and healthy-stock indicators (PRD DASH-05).
 */

import { useMemo } from 'react'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import type { Product } from '../types'

interface StockAlertsProps {
  products: Product[]
}

export default function StockAlerts({ products }: StockAlertsProps) {
  const lowStock = useMemo(
    () => products.filter((p) => p.stock_level <= p.min_stock_alert),
    [products],
  )
  const healthyStock = useMemo(
    () => products.filter((p) => p.stock_level > p.min_stock_alert),
    [products],
  )

  return (
    <div className="card card--pad">
      <div className="section-title">Stock Alerts</div>

      {lowStock.length === 0 && healthyStock.length === 0 ? (
        <div className="text-sec text-sm" style={{ padding: '12px 0' }}>
          No inventory items yet. Add parts in the Inventory page.
        </div>
      ) : (
        <>
          {lowStock.length > 0 && (
            <div className="mb-2">
              <div
                className="flex items-center gap-2 text-sm fw-700 mb-2"
                style={{ color: 'var(--color-warning)' }}
              >
                <AlertTriangle size={15} /> Low Stock ({lowStock.length})
              </div>
              {lowStock.map((p) => (
                <div className="stock-row" key={p.id}>
                  <div>
                    <div className="fw-700 text-sm">{p.name}</div>
                    <div className="text-xs text-sec">
                      Min alert: {p.min_stock_alert}
                    </div>
                  </div>
                  <span className="badge badge--warning">{p.stock_level} left</span>
                </div>
              ))}
            </div>
          )}

          {healthyStock.length > 0 && (
            <div>
              <div
                className="flex items-center gap-2 text-sm fw-700 mb-2"
                style={{ color: 'var(--color-success)' }}
              >
                <CheckCircle2 size={15} /> Healthy Stock ({healthyStock.length})
              </div>
              {healthyStock.slice(0, 4).map((p) => (
                <div className="stock-row" key={p.id}>
                  <div className="fw-700 text-sm">{p.name}</div>
                  <span className="badge badge--success">{p.stock_level} in stock</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
