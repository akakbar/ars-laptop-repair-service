/**
 * ProductPicker — autocomplete inventory part selector for repair forms.
 * Adds JobProduct rows with quantity; used by RepairFormPage. PRD INV-05 / REP-15.
 */

import { useMemo, useRef, useState } from 'react'
import { Search, Plus, Trash2, PackageX } from 'lucide-react'
import type { JobProduct, Product } from '../types'
import { makeInternalId } from '../services/storageService'
import { formatINR } from '../services/whatsappService'

interface ProductPickerProps {
  products: Product[]
  value: JobProduct[]
  onChange: (next: JobProduct[]) => void
  jobId: string
}

export default function ProductPicker({
  products,
  value,
  onChange,
  jobId,
}: ProductPickerProps) {
  const [query, setQuery] = useState('')
  const [qty, setQty] = useState(1)
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const used = new Set(value.map((v) => v.product_id))
    return products
      .filter(
        (p) =>
          !used.has(p.id) && p.name.toLowerCase().includes(q),
      )
      .slice(0, 6)
  }, [products, query, value])

  const addProduct = (p: Product) => {
    const jp: JobProduct = {
      id: makeInternalId('jp-'),
      job_id: jobId,
      product_id: p.id,
      name: p.name,
      price: p.standard_price,
      quantity: Math.max(1, qty),
    }
    onChange([...value, jp])
    setQuery('')
    setQty(1)
    setOpen(false)
    setHighlight(0)
    inputRef.current?.focus()
  }

  const removeAt = (id: string) =>
    onChange(value.filter((v) => v.id !== id))

  const updateQty = (id: string, quantity: number) =>
    onChange(
      value.map((v) =>
        v.id === id ? { ...v, quantity: Math.max(1, quantity) } : v,
      ),
    )

  const updatePrice = (id: string, price: number) =>
    onChange(value.map((v) => (v.id === id ? { ...v, price } : v)))

  return (
    <div>
      <div style={{ position: 'relative' }}>
        <div className="flex gap-2">
          <div className="flex items-center gap-2 flex-1">
            <Search size={15} className="text-muted" />
            <input
              ref={inputRef}
              className="input"
              placeholder="Search inventory parts to attach…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setOpen(true)
                setHighlight(0)
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  setHighlight((h) => Math.min(h + 1, matches.length - 1))
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  setHighlight((h) => Math.max(h - 1, 0))
                } else if (e.key === 'Enter' && matches[highlight]) {
                  e.preventDefault()
                  addProduct(matches[highlight])
                } else if (e.key === 'Escape') {
                  setOpen(false)
                }
              }}
              aria-label="Search products"
            />
          </div>
          <input
            type="number"
            min={1}
            className="input"
            style={{ width: 90 }}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
            aria-label="Quantity"
          />
        </div>

        {open && matches.length > 0 && (
          <div
            className="card"
            style={{
              position: 'absolute',
              top: 'calc(100% + 6px)',
              left: 0,
              right: 0,
              zIndex: 20,
              overflow: 'hidden',
            }}
          >
            {matches.map((p, i) => (
              <button
                key={p.id}
                type="button"
                className="flex items-center justify-between"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  textAlign: 'left',
                  background:
                    i === highlight ? 'var(--color-surface-hover)' : 'transparent',
                }}
                onMouseEnter={() => setHighlight(i)}
                onClick={() => addProduct(p)}
              >
                <span>
                  <span className="fw-700 text-sm">{p.name}</span>
                  <span className="text-xs text-sec" style={{ marginLeft: 8 }}>
                    {p.stock_level} in stock
                  </span>
                </span>
                <span className="badge badge--info">{formatINR(p.standard_price)}</span>
              </button>
            ))}
          </div>
        )}

        {open && query.trim() && matches.length === 0 && (
          <div
            className="card card--pad text-sm text-sec"
            style={{
              position: 'absolute',
              top: 'calc(100% + 6px)',
              left: 0,
              right: 0,
              zIndex: 20,
            }}
          >
            <PackageX
              size={16}
              style={{ verticalAlign: '-3px', marginRight: 6 }}
            />
            No matching parts. Add them in the Inventory page.
          </div>
        )}
      </div>

      {value.length > 0 && (
        <div className="attached-list mt-4">
          {value.map((jp) => (
            <div className="attached-item" key={jp.id}>
              <div className="flex-1">
                <div className="fw-700 text-sm">{jp.name}</div>
                <div className="text-xs text-sec">
                  {formatINR(jp.price)} ×{' '}
                  <input
                    type="number"
                    min={1}
                    value={jp.quantity}
                    onChange={(e) =>
                      updateQty(jp.id, Math.max(1, Number(e.target.value) || 1))
                    }
                    className="input"
                    style={{
                      width: 56,
                      padding: '2px 6px',
                      display: 'inline-block',
                    }}
                  />{' '}
                  ={' '}
                  <input
                    type="number"
                    min={0}
                    value={jp.price}
                    onChange={(e) =>
                      updatePrice(jp.id, Math.max(0, Number(e.target.value) || 0))
                    }
                    className="input"
                    style={{
                      width: 72,
                      padding: '2px 6px',
                      display: 'inline-block',
                    }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="fw-700 text-sm">
                  {formatINR(jp.price * jp.quantity)}
                </span>
                <button
                  type="button"
                  className="btn--icon btn--danger btn--sm"
                  onClick={() => removeAt(jp.id)}
                  aria-label={`Remove ${jp.name}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {value.length === 0 && (
        <div
          className="text-xs text-muted flex items-center gap-2 mt-2"
          style={{ fontStyle: 'italic' }}
        >
          <Plus size={13} /> No parts attached yet.
        </div>
      )}
    </div>
  )
}
