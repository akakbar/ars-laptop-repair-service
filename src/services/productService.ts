/**
 * productService — inventory CRUD + atomic stock RPC via Supabase.
 */

import type { Product } from '../types'
import { supabase } from '../lib/supabase'

export type ProductInput = Omit<Product, 'id' | 'created_at'>

function mapProduct(row: {
  id: string
  name: string
  standard_price: number
  stock_level: number
  min_stock_alert: number
  created_at: string
}): Product {
  return {
    id: row.id,
    name: row.name,
    standard_price: Number(row.standard_price) || 0,
    stock_level: Number(row.stock_level) || 0,
    min_stock_alert: Number(row.min_stock_alert) || 0,
    created_at: row.created_at,
  }
}

export async function getAllProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: true })

  if (error) {
    throw new Error('Failed to fetch products: ' + error.message)
  }
  return (data ?? []).map(mapProduct)
}

export async function getProduct(id: string): Promise<Product | undefined> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) {
    throw new Error('Failed to fetch product: ' + error.message)
  }
  return data ? mapProduct(data) : undefined
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .insert([input])
    .select()
    .single()

  if (error || !data) {
    throw new Error('Failed to create product: ' + (error?.message ?? 'Unknown error'))
  }
  return mapProduct(data)
}

export async function updateProduct(
  id: string,
  patch: Partial<ProductInput>,
): Promise<Product | null> {
  const { data, error } = await supabase
    .from('products')
    .update(patch)
    .eq('id', id)
    .select()
    .maybeSingle()

  if (error) {
    throw new Error('Failed to update product: ' + error.message)
  }
  return data ? mapProduct(data) : null
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) {
    throw new Error('Failed to delete product: ' + error.message)
  }
}

export async function adjustStock(productId: string, delta: number): Promise<void> {
  if (!delta) return
  const { error } = await supabase.rpc('adjust_stock', { p_id: productId, delta })
  if (error) {
    throw new Error('Failed to adjust stock: ' + error.message)
  }
}

export function isLowStock(p: Product): boolean {
  return p.stock_level <= p.min_stock_alert
}

export function isHealthyStock(p: Product): boolean {
  return p.stock_level > p.min_stock_alert
}
