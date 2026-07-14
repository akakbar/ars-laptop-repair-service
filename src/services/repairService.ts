import type {
  JobProduct,
  RepairJob,
  RepairStatus,
  PaymentStatus,
} from '../types'
import { supabase } from '../lib/supabase'

export async function nextJobId(): Promise<string> {
  const year = new Date().getFullYear()
  const prefix = `ARS-${year}-%`
  
  const { data } = await supabase
    .from('repair_jobs')
    .select('job_id')
    .like('job_id', prefix)
    .order('job_id', { ascending: false })
    .limit(1)
    
  let maxSeq = 0
  if (data && data.length > 0) {
    const m = /^ARS-(\d{4})-(\d+)$/.exec(data[0].job_id)
    if (m) {
      maxSeq = Number(m[2])
    }
  }
  return `ARS-${year}-${String(maxSeq + 1).padStart(4, '0')}`
}

export function getJobTotal(job: RepairJob): number {
  const parts = job.job_products?.reduce(
    (sum, p) => sum + p.price * p.quantity,
    0,
  ) || 0
  return (job.repair_charge || 0) + parts
}

export function getJobBalance(job: RepairJob): number {
  return getJobTotal(job) - (job.advance_paid || 0)
}

export type NewRepairJobInput = Omit<
  RepairJob,
  'id' | 'job_id' | 'created_at' | 'updated_at'
> & {
  customCreatedAt?: string
}

export async function createJob(input: NewRepairJobInput): Promise<RepairJob> {
  const now = input.customCreatedAt ?? new Date().toISOString()
  const jobIdStr = await nextJobId()
  
  const { data: jobData, error: jobError } = await supabase
    .from('repair_jobs')
    .insert([{
      job_id: jobIdStr,
      client_name: input.client_name,
      mobile_number: input.mobile_number,
      address: input.address,
      device_type: input.device_type,
      device_brand: input.device_brand,
      device_model: input.device_model,
      serial_number: input.serial_number,
      repair_issue: input.repair_issue,
      repair_notes: input.repair_notes,
      status: input.status,
      repair_charge: input.repair_charge ?? 0,
      payment_status: input.payment_status,
      advance_paid: input.advance_paid ?? 0,
      created_at: now,
      updated_at: now,
    }])
    .select()
    .single()
    
  if (jobError || !jobData) {
    throw new Error('Failed to create repair job: ' + jobError?.message)
  }
  
  let insertedProducts: JobProduct[] = []
  if (input.job_products && input.job_products.length > 0) {
    const partsToInsert = input.job_products.map(jp => ({
      job_id: jobData.id,
      product_id: jp.product_id,
      name: jp.name,
      price: jp.price,
      quantity: jp.quantity
    }))
    
    const { data: jpData, error: jpError } = await supabase
      .from('job_products')
      .insert(partsToInsert)
      .select()
      
    if (jpError) {
      console.error('Failed to attach products:', jpError)
    } else {
      insertedProducts = jpData as JobProduct[]
      // Update stock levels
      for (const jp of jpData) {
        // Find current stock
        const { data: prodData } = await supabase.from('products').select('stock_level').eq('id', jp.product_id).single()
        if (prodData) {
          await supabase.from('products').update({ stock_level: prodData.stock_level - jp.quantity }).eq('id', jp.product_id)
        }
      }
    }
  }

  return { ...jobData, job_products: insertedProducts } as RepairJob
}

export async function updateJob(
  id: string,
  patch: Partial<Omit<RepairJob, 'id' | 'job_id' | 'created_at'>>,
): Promise<RepairJob | null> {
  const { job_products, ...jobPatch } = patch
  const jobPatchData = { ...jobPatch, updated_at: new Date().toISOString() }

  const { data: updatedJob, error } = await supabase
    .from('repair_jobs')
    .update(jobPatchData)
    .eq('id', id)
    .select()
    .single()
    
  if (error || !updatedJob) return null

  // Reconcile stock only if parts changed.
  if (job_products !== undefined) {
    const { data: oldParts } = await supabase.from('job_products').select('*').eq('job_id', id)
    
    if (oldParts) {
      for (const jp of oldParts) {
        const { data: prodData } = await supabase.from('products').select('stock_level').eq('id', jp.product_id).single()
        if (prodData) {
          await supabase.from('products').update({ stock_level: prodData.stock_level + jp.quantity }).eq('id', jp.product_id)
        }
      }
    }
    
    await supabase.from('job_products').delete().eq('job_id', id)
    
    if (job_products.length > 0) {
      const partsToInsert = job_products.map(jp => ({
        job_id: id,
        product_id: jp.product_id,
        name: jp.name,
        price: jp.price,
        quantity: jp.quantity
      }))
      const { data: newParts } = await supabase.from('job_products').insert(partsToInsert).select()
      
      if (newParts) {
        for (const jp of newParts) {
          const { data: prodData } = await supabase.from('products').select('stock_level').eq('id', jp.product_id).single()
          if (prodData) {
            await supabase.from('products').update({ stock_level: prodData.stock_level - jp.quantity }).eq('id', jp.product_id)
          }
        }
        const obj: any = updatedJob; obj.job_products = newParts
      }
    } else {
      const obj: any = updatedJob; obj.job_products = []
    }
  } else {
    // Keep existing parts
    const { data: existingParts } = await supabase.from('job_products').select('*').eq('job_id', id)
    const obj: any = updatedJob; obj.job_products = existingParts || []
  }

  return updatedJob as RepairJob
}

export async function deleteJob(id: string): Promise<void> {
  const { data: target } = await supabase.from('job_products').select('*').eq('job_id', id)
  
  if (target) {
    for (const jp of target) {
      const { data: prodData } = await supabase.from('products').select('stock_level').eq('id', jp.product_id).single()
      if (prodData) {
        await supabase.from('products').update({ stock_level: prodData.stock_level + jp.quantity }).eq('id', jp.product_id)
      }
    }
  }
  
  await supabase.from('repair_jobs').delete().eq('id', id)
}

export async function getJob(id: string): Promise<RepairJob | undefined> {
  const { data, error } = await supabase
    .from('repair_jobs')
    .select('*, job_products(*)')
    .eq('id', id)
    .single()
    
  if (error || !data) return undefined
  return data as RepairJob
}

export async function getJobByDisplayId(displayId: string): Promise<RepairJob | undefined> {
  const { data, error } = await supabase
    .from('repair_jobs')
    .select('*, job_products(*)')
    .eq('job_id', displayId)
    .single()
    
  if (error || !data) return undefined
  return data as RepairJob
}

const STATUS_CYCLE: RepairStatus[] = ['Pending', 'Repaired', 'Return']

export function nextStatus(status: RepairStatus): RepairStatus {
  const i = STATUS_CYCLE.indexOf(status)
  return STATUS_CYCLE[(i + 1) % STATUS_CYCLE.length]!
}

export function togglePayment(status: PaymentStatus): PaymentStatus {
  return status === 'Paid' ? 'Unpaid' : 'Paid'
}

export async function getAllJobsSorted(): Promise<RepairJob[]> {
  const { data, error } = await supabase
    .from('repair_jobs')
    .select('*, job_products(*)')
    .order('created_at', { ascending: false })
    
  if (error) {
    console.error('Error fetching jobs:', error)
    return []
  }
  return data as RepairJob[]
}
