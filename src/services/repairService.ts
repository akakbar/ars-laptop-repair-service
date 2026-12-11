/**
 * repairService — job CRUD, sequential ID generation, financial calc, stock sync (Supabase).
 */

import type {
  JobProduct,
  PaymentStatus,
  RepairJob,
  RepairStatus,
} from '../types'
import type { Database } from '../types/supabase'
import { supabase } from '../lib/supabase'
import { adjustStock } from './productService'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function toDbProductId(productId: string | null | undefined): string | null {
  if (!productId || !UUID_RE.test(productId)) return null
  return productId
}

function mapJobProduct(row: {
  id: string
  job_id: string
  product_id: string | null
  name: string
  price: number
  quantity: number
}): JobProduct {
  return {
    id: row.id,
    job_id: row.job_id,
    product_id: row.product_id,
    name: row.name,
    price: Number(row.price) || 0,
    quantity: Number(row.quantity) || 1,
  }
}

function mapRepairJob(row: {
  id: string
  job_id: string
  client_name: string
  mobile_number: string
  address: string | null
  device_type: string
  device_brand: string
  device_model: string
  serial_number: string | null
  repair_issue: string
  repair_notes: string | null
  status: string
  repair_charge: number
  payment_status: string
  advance_paid: number
  created_at: string
  updated_at: string
  job_products?: Array<{
    id: string
    job_id: string
    product_id: string | null
    name: string
    price: number
    quantity: number
  }>
}): RepairJob {
  return {
    id: row.id,
    job_id: row.job_id,
    client_name: row.client_name,
    mobile_number: row.mobile_number,
    address: row.address ?? undefined,
    device_type: row.device_type,
    device_brand: row.device_brand,
    device_model: row.device_model,
    serial_number: row.serial_number ?? undefined,
    repair_issue: row.repair_issue,
    repair_notes: row.repair_notes ?? undefined,
    status: row.status as RepairStatus,
    repair_charge: Number(row.repair_charge) || 0,
    payment_status: row.payment_status as PaymentStatus,
    advance_paid: Number(row.advance_paid) || 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
    job_products: (row.job_products ?? []).map(mapJobProduct),
  }
}

/** Sequential display job ID: `ARS-{YEAR}-{NNNN}`. */
export async function nextJobId(year = new Date().getFullYear()): Promise<string> {
  const { data, error } = await supabase
    .from('repair_jobs')
    .select('job_id')
    .like('job_id', `ARS-${year}-%`)

  if (error) {
    throw new Error('Failed to generate job ID: ' + error.message)
  }

  let maxSeq = 0
  for (const row of data ?? []) {
    const m = /^ARS-(\d{4})-(\d+)$/.exec(row.job_id)
    if (m && Number(m[1]) === year) {
      maxSeq = Math.max(maxSeq, Number(m[2]))
    }
  }
  return `ARS-${year}-${String(maxSeq + 1).padStart(4, '0')}`
}

export function getJobTotal(job: RepairJob): number {
  const parts = job.job_products.reduce(
    (sum, p) => sum + p.price * p.quantity,
    0,
  )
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
  const year = new Date(now).getFullYear()

  let jobData: Parameters<typeof mapRepairJob>[0] | null = null
  let lastErr: { code?: string; message: string } | null = null

  // Retry a few times if another device grabbed the same sequential job_id.
  for (let attempt = 0; attempt < 3; attempt++) {
    const jobId = await nextJobId(year)
    const { data, error } = await supabase
      .from('repair_jobs')
      .insert([
        {
          job_id: jobId,
          client_name: input.client_name,
          mobile_number: input.mobile_number,
          address: input.address ?? null,
          device_type: input.device_type,
          device_brand: input.device_brand,
          device_model: input.device_model,
          serial_number: input.serial_number ?? null,
          repair_issue: input.repair_issue,
          repair_notes: input.repair_notes ?? null,
          status: input.status,
          repair_charge: input.repair_charge ?? 0,
          payment_status: input.payment_status,
          advance_paid: input.advance_paid ?? 0,
          created_at: now,
          updated_at: now,
        },
      ])
      .select()
      .single()

    if (!error && data) {
      jobData = data
      break
    }
    lastErr = error
    if (error?.code !== '23505') break
  }

  if (!jobData) {
    throw new Error('Failed to create repair job: ' + (lastErr?.message ?? 'Unknown error'))
  }

  let insertedProducts: JobProduct[] = []
  if (input.job_products && input.job_products.length > 0) {
    const partsToInsert = input.job_products.map((jp) => ({
      job_id: jobData.id,
      product_id: toDbProductId(jp.product_id),
      name: jp.name,
      price: jp.price,
      quantity: jp.quantity,
    }))

    const { data: jpData, error: jpError } = await supabase
      .from('job_products')
      .insert(partsToInsert)
      .select()

    if (jpError) {
      await supabase.from('repair_jobs').delete().eq('id', jobData.id)
      throw new Error('Failed to attach parts to job: ' + jpError.message)
    }

    insertedProducts = (jpData ?? []).map(mapJobProduct)
    for (const jp of insertedProducts) {
      if (jp.product_id) {
        await adjustStock(jp.product_id, -jp.quantity)
      }
    }
  }

  return mapRepairJob({ ...jobData, job_products: insertedProducts })
}

export async function updateJob(
  id: string,
  patch: Partial<Omit<RepairJob, 'id' | 'job_id' | 'created_at'>> & {
    customCreatedAt?: string
  },
): Promise<RepairJob | null> {
  const { job_products, customCreatedAt, ...jobPatch } = patch
  const dbPatch: Database['public']['Tables']['repair_jobs']['Update'] = {
    ...jobPatch,
    updated_at: new Date().toISOString(),
  }
  if (customCreatedAt) {
    dbPatch.created_at = customCreatedAt
  }
  if ('address' in jobPatch) dbPatch.address = jobPatch.address ?? null
  if ('serial_number' in jobPatch) dbPatch.serial_number = jobPatch.serial_number ?? null
  if ('repair_notes' in jobPatch) dbPatch.repair_notes = jobPatch.repair_notes ?? null

  const { data: updatedJob, error } = await supabase
    .from('repair_jobs')
    .update(dbPatch)
    .eq('id', id)
    .select()
    .maybeSingle()

  if (error) {
    throw new Error('Failed to update repair job: ' + error.message)
  }
  if (!updatedJob) return null

  let finalProducts: JobProduct[] = []

  if (job_products !== undefined) {
    const { data: oldParts, error: oldErr } = await supabase
      .from('job_products')
      .select('*')
      .eq('job_id', id)

    if (oldErr) {
      throw new Error('Failed to load existing job parts: ' + oldErr.message)
    }

    const { error: delErr } = await supabase
      .from('job_products')
      .delete()
      .eq('job_id', id)

    if (delErr) {
      throw new Error('Failed to update job parts: ' + delErr.message)
    }

    if (job_products.length > 0) {
      const partsToInsert = job_products.map((jp) => ({
        job_id: id,
        product_id: toDbProductId(jp.product_id),
        name: jp.name,
        price: jp.price,
        quantity: jp.quantity,
      }))

      const { data: newParts, error: insErr } = await supabase
        .from('job_products')
        .insert(partsToInsert)
        .select()

      if (insErr) {
        throw new Error('Failed to save updated job parts: ' + insErr.message)
      }
      finalProducts = (newParts ?? []).map(mapJobProduct)
    }

    for (const jp of oldParts ?? []) {
      if (jp.product_id) {
        await adjustStock(jp.product_id, jp.quantity)
      }
    }
    for (const jp of finalProducts) {
      if (jp.product_id) {
        await adjustStock(jp.product_id, -jp.quantity)
      }
    }
  } else {
    const { data: existingParts, error: partsErr } = await supabase
      .from('job_products')
      .select('*')
      .eq('job_id', id)

    if (partsErr) {
      throw new Error('Failed to load job parts: ' + partsErr.message)
    }
    finalProducts = (existingParts ?? []).map(mapJobProduct)
  }

  return mapRepairJob({ ...updatedJob, job_products: finalProducts })
}

export async function deleteJob(id: string): Promise<void> {
  const { data: parts, error: partsErr } = await supabase
    .from('job_products')
    .select('product_id, quantity')
    .eq('job_id', id)

  if (partsErr) {
    throw new Error('Failed to load job parts before delete: ' + partsErr.message)
  }

  const { error: delErr } = await supabase
    .from('repair_jobs')
    .delete()
    .eq('id', id)

  if (delErr) {
    throw new Error('Failed to delete repair job: ' + delErr.message)
  }

  for (const jp of parts ?? []) {
    if (jp.product_id) {
      await adjustStock(jp.product_id, jp.quantity)
    }
  }
}

export async function getJob(id: string): Promise<RepairJob | undefined> {
  const { data, error } = await supabase
    .from('repair_jobs')
    .select('*, job_products(*)')
    .eq('id', id)
    .maybeSingle()

  if (error) {
    throw new Error('Failed to fetch repair job: ' + error.message)
  }
  return data ? mapRepairJob(data) : undefined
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
    throw new Error('Failed to fetch repair jobs: ' + error.message)
  }
  return (data ?? []).map(mapRepairJob)
}
