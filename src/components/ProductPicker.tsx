/**
 * ProductPicker — inventory autocomplete & custom part entry for repair forms.
 * Adds JobProduct rows with quantity; used by RepairFormPage. PRD INV-05 / REP-15.
 */

import { useMemo, useRef, useState } from 'react'
import { Search, Plus, Trash2, Package, PackageX } from 'lucide-react'
import type { JobProduct, Product } from '../types'
import { makeInternalId } from '../services/storageService'
import { formatINR } from '../services/whatsappService'
import { Input } from './ui/Input'
import { Button } from './ui/Button'
import { Badge } from './ui/Badge'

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
  const [customOpen, setCustomOpen] = useState(false)
  const [customName, setCustomName] = useState('')
  const [customPrice, setCustomPrice] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const customNameRef = useRef<HTMLInputElement>(null)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const used = new Set(value.map((v) => v.product_id))
    return products
      .filter((p) => !used.has(p.id) && p.name.toLowerCase().includes(q))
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

  const openCustomForm = (prefill = '') => {
    setCustomName(prefill)
    setCustomPrice(0)
    setCustomOpen(true)
    setOpen(false)
    setTimeout(() => customNameRef.current?.focus(), 0)
  }

  const addCustomPart = () => {
    const name = customName.trim()
    if (!name) {
      customNameRef.current?.focus()
      return
    }
    const jp: JobProduct = {
      id: makeInternalId('jp-'),
      job_id: jobId,
      product_id: makeInternalId('custom-'),
      name,
      price: Math.max(0, Number(customPrice) || 0),
      quantity: Math.max(1, qty),
    }
    onChange([...value, jp])
    setCustomName('')
    setCustomPrice(0)
    setQty(1)
    setQuery('')
    setCustomOpen(false)
  }

  const onPrimaryAdd = () => {
    if (matches[highlight]) {
      addProduct(matches[highlight])
      return
    }
    openCustomForm(query.trim())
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
    <div className="relative w-full flex-col gap-md">
      <div className="flex flex-wrap gap-sm relative">
        <div className="flex items-center gap-sm flex-1 relative" style={{ minWidth: 'min(180px, 100%)' }}>
          <Search size={15} className="text-muted absolute left-3" />
          <Input
            ref={inputRef}
            style={{ paddingLeft: '34px' }}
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
              } else if (e.key === 'Enter') {
                e.preventDefault()
                onPrimaryAdd()
              } else if (e.key === 'Escape') {
                setOpen(false)
              }
            }}
            aria-label="Search products"
          />
        </div>
        <Input
          type="number"
          min={1}
          style={{ width: 84 }}
          value={qty}
          onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
          aria-label="Quantity"
        />
        <button
          type="button"
          className="btn btn-field focus-ring"
          onClick={onPrimaryAdd}
        >
          <Plus size={15} /> Add
        </button>

        {open && matches.length > 0 && (
          <div className="card absolute w-full z-20 mt-xs p-0 overflow-hidden" style={{ top: '100%' }}>
            {matches.map((p, i) => (
              <button
                key={p.id}
                type="button"
                className="flex items-center justify-between gap-sm w-full"
                style={{
                  padding: '10px 14px',
                  textAlign: 'left',
                  background:
                    i === highlight ? 'var(--color-surface-soft)' : 'transparent',
                }}
                onMouseEnter={() => setHighlight(i)}
                onClick={() => addProduct(p)}
              >
                <span>
                  <span className="text-body-sm-medium">{p.name}</span>
                  <span className="text-xs text-steel ml-xs">
                    {p.stock_level} in stock
                  </span>
                </span>
                <Badge variant="purple">{formatINR(p.standard_price)}</Badge>
              </button>
            ))}
          </div>
        )}

        {open && query.trim() && matches.length === 0 && (
          <div
            className="card absolute w-full z-20 mt-xs flex items-center justify-between gap-sm flex-wrap"
            style={{ top: '100%', padding: 'var(--spacing-sm) var(--spacing-md)' }}
          >
            <span className="text-sm text-steel flex items-center gap-xs">
              <PackageX size={16} />
              No matching inventory parts.
            </span>
            <button
              type="button"
              className="btn btn-ghost text-brand-green-dark"
              style={{ gap: '6px', padding: '6px 10px' }}
              onClick={() => openCustomForm(query.trim())}
            >
              <Plus size={14} /> Add &ldquo;{query.trim()}&rdquo;
            </button>
          </div>
        )}
      </div>

      {customOpen && (
        <div
          className="flex flex-wrap items-end gap-sm p-md"
          style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-hairline)',
            borderRadius: 'var(--rounded-md)',
          }}
        >
          <div className="field flex-1" style={{ minWidth: 'min(180px, 100%)' }}>
            <label htmlFor="custom_part_name" className="text-xs text-steel">
              Part Name
            </label>
            <Input
              ref={customNameRef}
              id="custom_part_name"
              placeholder="e.g. SSD 512GB, Thermal Paste"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addCustomPart()
                }
              }}
            />
          </div>
          <div className="field" style={{ flex: '1 1 110px', maxWidth: 160 }}>
            <label htmlFor="custom_part_price" className="text-xs text-steel">
              Price (₹)
            </label>
            <Input
              id="custom_part_price"
              type="number"
              min={0}
              value={customPrice}
              onChange={(e) => setCustomPrice(Math.max(0, Number(e.target.value) || 0))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addCustomPart()
                }
              }}
            />
          </div>
          <div className="flex items-center gap-xs">
            <button
              type="button"
              className="btn btn-field focus-ring"
              style={{
                background: 'var(--color-brand-green)',
                color: 'var(--color-brand-teal-deep)',
                borderColor: 'transparent',
              }}
              onClick={addCustomPart}
            >
              <Plus size={15} /> Add Part
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ height: 44 }}
              onClick={() => setCustomOpen(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {value.length > 0 && (
        <div className="flex-col gap-sm">
          {value.map((jp) => (
            <div
              className="flex flex-wrap items-center justify-between gap-sm p-sm"
              style={{ borderBottom: '1px solid var(--color-hairline)' }}
              key={jp.id}
            >
              <div className="flex-1">
                <div className="text-body-sm-medium">{jp.name}</div>
                <div className="text-xs text-steel mt-xs flex items-center gap-xs">
                  {formatINR(jp.price)} ×{' '}
                  <Input
                    type="number"
                    min={1}
                    value={jp.quantity}
                    onChange={(e) =>
                      updateQty(jp.id, Math.max(1, Number(e.target.value) || 1))
                    }
                    style={{ width: 60, height: 28, padding: '2px 8px' }}
                  />{' '}
                  ={' '}
                  <Input
                    type="number"
                    min={0}
                    value={jp.price}
                    onChange={(e) =>
                      updatePrice(jp.id, Math.max(0, Number(e.target.value) || 0))
                    }
                    style={{ width: 80, height: 28, padding: '2px 8px' }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-md">
                <span className="text-body-sm-medium">
                  {formatINR(jp.price * jp.quantity)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  className="text-accent-pink p-xs"
                  onClick={() => removeAt(jp.id)}
                  aria-label={`Remove ${jp.name}`}
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {value.length === 0 && !customOpen && (
        <div
          className="flex items-center justify-between gap-sm flex-wrap"
          style={{
            padding: '12px 14px',
            background: 'var(--color-surface)',
            border: '1px dashed var(--color-hairline-strong)',
            borderRadius: 'var(--rounded-md)',
          }}
        >
          <span className="flex items-center gap-xs text-body-sm text-muted">
            <Package size={16} className="text-steel" />
            No parts attached yet.
          </span>
          <button
            type="button"
            className="btn btn-field focus-ring"
            style={{ height: 36, padding: '0 12px', fontSize: 13 }}
            onClick={() => openCustomForm(query.trim())}
          >
            <Plus size={14} /> Add Part
          </button>
        </div>
      )}
    </div>
  )
}
