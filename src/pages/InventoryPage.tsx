/**
 * InventoryPage — full CRUD for products. PRD §6.4.
 */

import { useMemo, useState, type FormEvent } from 'react'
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
  const [products, setProducts] = useState<Product[]>(() => getAllProducts())
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM)
  const [modalOpen, setModalOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null)

  const refresh = () => setProducts(getAllProducts())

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

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error('Product name is required.')
      return
    }
    if (editing) {
      updateProduct(editing.id, form)
      toast.success('Product updated.')
    } else {
      createProduct(form)
      toast.success('Product added.')
    }
    setModalOpen(false)
    refresh()
  }

  const onDelete = () => {
    if (!confirmDelete) return
    deleteProduct(confirmDelete.id)
    toast.success('Product deleted.')
    setConfirmDelete(null)
    refresh()
  }

  const lowCount = products.filter(isLowStock).length

  return (
    <div className="flex-col" style={{ display: 'flex', gap: 18 }}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="page-title">Inventory</div>
          <div className="page-subtitle">
            {products.length} item{products.length === 1 ? '' : 's'}
            {lowCount > 0 && (
              <span style={{ color: 'var(--color-warning)' }}>
                {' '}
                · {lowCount} low on stock
              </span>
            )}
          </div>
        </div>
        <button className="btn btn--primary" onClick={openNew}>
          <Plus size={16} /> Add Product
        </button>
      </div>

      <div className="card card--pad">
        <div className="flex items-center gap-2">
          <Search size={16} className="text-muted" />
          <input
            className="input"
            placeholder="Search products…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state__icon">
              <PackageX />
            </div>
            <div className="fw-700">No products</div>
            <div className="text-sm text-sec">
              {products.length === 0
                ? 'Add your first inventory part to get started.'
                : 'No products match your search.'}
            </div>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Min Alert</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const low = isLowStock(p)
                  return (
                    <tr key={p.id}>
                      <td className="fw-700">{p.name}</td>
                      <td>{formatINR(p.standard_price)}</td>
                      <td>{p.stock_level}</td>
                      <td>{p.min_stock_alert}</td>
                      <td>
                        {low ? (
                          <span className="badge badge--warning">
                            <AlertTriangle size={12} /> Low
                          </span>
                        ) : (
                          <span className="badge badge--success">
                            <CheckCircle2 size={12} /> Healthy
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
                          <button
                            className="btn--icon btn--sm"
                            onClick={() => openEdit(p)}
                            aria-label={`Edit ${p.name}`}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            className="btn--icon btn--danger btn--sm"
                            onClick={() => setConfirmDelete(p)}
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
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
            <div className="modal__foot">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn--primary">
                {editing ? 'Save' : 'Add'}
              </button>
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
            <div className="modal__foot">
              <button
                className="btn btn--ghost"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button className="btn btn--danger" onClick={onDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
