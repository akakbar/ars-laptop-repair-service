import type { Product } from '../types'
import { supabase } from '../lib/supabase'

export type ProductInput = Omit<Product, 'id' | 'created_at'>

export async function getAllProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: true })
  
  if (error) {
    console.error('Error fetching products:', error)
    return []
  }
  return data as Product[]
}

export async function getProduct(id: string): Promise<Product | undefined> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .single()
  
  if (error || !data) return undefined
  return data as Product
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .insert([input])
    .select()
    .single()
    
  if (error || !data) {
    throw new Error('Failed to create product: ' + error?.message)
  }
  return data as Product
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
    .single()
    
  if (error) return null
  return data as Product
}

export async function deleteProduct(id: string): Promise<void> {
  await supabase.from('products').delete().eq('id', id)
}

export async function adjustStock(productId: string, delta: number): Promise<void> {
  // Use atomic RPC to avoid race conditions.
  // Note: Requires 'adjust_stock' RPC function in Supabase:
  // create function adjust_stock(p_id uuid, delta int) returns void as $$ ... $$ language plpgsql;
  // @ts-ignore: adjust_stock RPC must be created manually in Supabase
  await supabase.rpc('adjust_stock', { p_id: productId, delta })
}

export function isLowStock(p: Product): boolean {
  return p.stock_level <= p.min_stock_alert
}

export function isHealthyStock(p: Product): boolean {
  return p.stock_level > p.min_stock_alert
}
