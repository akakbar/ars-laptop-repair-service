/**
 * InventoryPage — full CRUD for products. PRD §6.4.
 */

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  PackageX,
  Search,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { Product } from '../types'
import {
  createProduct,
  deleteProduct,
  getAllProducts,
  isLowStock,
  updateProduct,
} from '../services/productService'
import { formatINR } from '../services/whatsappService'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Badge } from '../components/ui/Badge'

interface ProductForm {
  name: string
  standard_price: number
  stock_level: number
  min_stock_alert: number
}

const EMPTY_FORM: ProductForm = {
  name: '',
  standard_price: 0,
  stock_level: 0,
  min_stock_alert: 0,
}

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM)
  const [modalOpen, setModalOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null)

  const refresh = useCallback(async () => {
    try {
      const data = await getAllProducts()
      setProducts(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load inventory.')
    }
  }, [])

  useEffect(() => {
    let active = true
    getAllProducts()
      .then((data) => {
        if (active) setProducts(data)
      })
      .catch((err) => {
        if (active) toast.error(err instanceof Error ? err.message : 'Failed to load inventory.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return products
    return products.filter((p) => p.name.toLowerCase().includes(q))
  }, [products, query])

  const openNew = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  const openEdit = (p: Product) => {
    setEditing(p)
    setForm({
      name: p.name,
      standard_price: p.standard_price,
      stock_level: p.stock_level,
      min_stock_alert: p.min_stock_alert,
    })
    setModalOpen(true)
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error('Product name is required.')
      return
    }
    try {
      if (editing) {
        await updateProduct(editing.id, form)
        toast.success('Product updated.')
      } else {
        await createProduct(form)
        toast.success('Product added.')
      }
      setModalOpen(false)
      await refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save product.')
    }
  }

  const onDelete = async () => {
    if (!confirmDelete) return
    try {
      await deleteProduct(confirmDelete.id)
      toast.success('Product deleted.')
      setConfirmDelete(null)
      await refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete product.')
    }
  }

  const lowCount = products.filter(isLowStock).length

  if (loading) {
    return (
      <div className="page-loader">
        <div className="spinner" />
      </div>
    )
  }

  return (
    <div className="flex-col gap-lg">
      <div className="flex items-center justify-between flex-wrap gap-sm">
        <div>
          <h1 className="heading-2">Inventory</h1>
          <p className="text-subtitle text-muted mt-2">
            {products.length} item{products.length === 1 ? '' : 's'}
            {lowCount > 0 && (
              <span className="text-semantic-warning-text ml-2">
                · {lowCount} low on stock
              </span>
            )}
          </p>
        </div>
        <Button variant="primary" onClick={openNew}>
          <Plus size={16} className="mr-2 inline" /> Add Product
        </Button>
      </div>

      <Card variant="base" className="flex-col gap-md">
        <div className="flex items-center gap-sm">
          <Search size={16} className="text-muted" />
          <Input
            fullWidth
            placeholder="Search products…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card variant="base" className="flex-col items-center justify-center py-12">
          <PackageX size={48} className="text-muted mb-4" />
          <h3 className="heading-4">No products</h3>
          <p className="text-body-sm text-muted mt-2">
            {products.length === 0
              ? 'Add your first inventory part to get started.'
              : 'No products match your search.'}
          </p>
        </Card>
      ) : (
        <Card variant="base">
          <div className="table-wrap" style={{ border: 'none', width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table className="table" style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-hairline)' }}>
                  <th style={{ padding: 'var(--spacing-sm)' }}>Name</th>
                  <th style={{ padding: 'var(--spacing-sm)' }}>Price</th>
                  <th style={{ padding: 'var(--spacing-sm)' }}>Stock</th>
                  <th style={{ padding: 'var(--spacing-sm)' }}>Min Alert</th>
                  <th style={{ padding: 'var(--spacing-sm)' }}>Status</th>
                  <th style={{ textAlign: 'right', padding: 'var(--spacing-sm)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const low = isLowStock(p)
                  return (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--color-hairline-soft)' }}>
                      <td style={{ padding: 'var(--spacing-sm)', fontWeight: 600 }}>{p.name}</td>
                      <td style={{ padding: 'var(--spacing-sm)' }}>{formatINR(p.standard_price)}</td>
                      <td style={{ padding: 'var(--spacing-sm)' }}>{p.stock_level}</td>
                      <td style={{ padding: 'var(--spacing-sm)' }}>{p.min_stock_alert}</td>
                      <td style={{ padding: 'var(--spacing-sm)' }}>
                        {low ? (
                          <Badge variant="orange">
                            <AlertTriangle size={12} className="mr-1 inline" /> Low
                          </Badge>
                        ) : (
                          <Badge variant="green-soft">
                            <CheckCircle2 size={12} className="mr-1 inline" /> Healthy
                          </Badge>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', padding: 'var(--spacing-sm)' }}>
                        <div className="flex gap-xs justify-end">
                          <Button
                            variant="ghost"
                            style={{ padding: '8px' }}
                            onClick={() => openEdit(p)}
                            aria-label={`Edit ${p.name}`}
                          >
                            <Pencil size={14} />
                          </Button>
                          <Button
                            variant="ghost"
                            style={{ padding: '8px' }}
                            onClick={() => setConfirmDelete(p)}
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 size={14} className="text-accent-pink" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={onSubmit}
          >
            <div className="modal__head">
              <h3>{editing ? 'Edit Product' : 'Add Product'}</h3>
            </div>
            <div className="modal__body">
              <div className="flex-col gap-3" style={{ display: 'flex' }}>
                <div className="field">
                  <label htmlFor="p_name">Product Name</label>
                  <input
                    id="p_name"
                    className="input"
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    autoFocus
                  />
                </div>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="p_price">Standard Price (₹)</label>
                    <input
                      id="p_price"
                      type="number"
                      min={0}
                      className="input"
                      value={form.standard_price}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          standard_price: Number(e.target.value) || 0,
                        }))
                      }
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="p_stock">Stock Level</label>
                    <input
                      id="p_stock"
                      type="number"
                      min={0}
                      className="input"
                      value={form.stock_level}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          stock_level: Number(e.target.value) || 0,
                        }))
                      }
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="p_min">Min Stock Alert</label>
                    <input
                      id="p_min"
                      type="number"
                      min={0}
                      className="input"
                      value={form.min_stock_alert}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          min_stock_alert: Number(e.target.value) || 0,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="modal__foot" style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--spacing-md)', marginTop: 'var(--spacing-lg)' }}>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                {editing ? 'Save' : 'Add'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {confirmDelete && (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__head">
              <h3>Delete Product?</h3>
            </div>
            <div className="modal__body">
              <p className="text-sm">
                Delete <strong>{confirmDelete.name}</strong>? This cannot be
                undone.
              </p>
            </div>
            <div className="modal__foot" style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--spacing-md)', marginTop: 'var(--spacing-lg)' }}>
              <Button
                variant="ghost"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </Button>
              <button className="btn btn-primary bg-accent-pink text-white" style={{ backgroundColor: 'var(--color-accent-pink)' }} onClick={onDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
