/**
 * productService — inventory CRUD + stock filtering.
 * See PRD §6.4.
 */

import type { Product } from '../types'
import {
  getProducts,
  makeInternalId,
  setProducts,
} from './storageService'

export type ProductInput = Omit<Product, 'id' | 'created_at'>

/** Return all products (creation order). */
export function getAllProducts(): Product[] {
  return getProducts()
}

/** Find a single product by id. */
export function getProduct(id: string): Product | undefined {
  return getProducts().find((p) => p.id === id)
}

/** Create a new product. */
export function createProduct(input: ProductInput): Product {
  const product: Product = {
    ...input,
    id: makeInternalId('prod-'),
    created_at: new Date().toISOString(),
  }
  const products = getProducts()
  products.push(product)
  setProducts(products)
  return product
}

/** Update an existing product by id. */
export function updateProduct(
  id: string,
  patch: Partial<ProductInput>,
): Product | null {
  const products = getProducts()
  const idx = products.findIndex((p) => p.id === id)
  if (idx === -1) return null
  products[idx] = { ...products[idx], ...patch }
  setProducts(products)
  return products[idx]
}

/** Delete a product by id. */
export function deleteProduct(id: string): void {
  setProducts(getProducts().filter((p) => p.id !== id))
}

/** Adjust stock level (used internally by repairService stock sync). */
export function adjustStock(productId: string, delta: number): void {
  const products = getProducts()
  const idx = products.findIndex((p) => p.id === productId)
  if (idx === -1) return
  products[idx].stock_level = products[idx].stock_level + delta
  setProducts(products)
}

// ─────────────────────────────────────────────────────────────────────────────
// Filtering helpers (PRD INV-03 / INV-04)
// ─────────────────────────────────────────────────────────────────────────────

export function isLowStock(p: Product): boolean {
  return p.stock_level <= p.min_stock_alert
}

export function isHealthyStock(p: Product): boolean {
  return p.stock_level > p.min_stock_alert
}

/** Products at or below their alert threshold. */
export function getLowStockProducts(): Product[] {
  return getProducts().filter(isLowStock)
}

/** Products above their alert threshold. */
export function getHealthyStockProducts(): Product[] {
  return getProducts().filter(isHealthyStock)
}
