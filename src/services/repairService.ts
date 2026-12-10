/**
 * repairService — job CRUD, ID generation, financial calc, stock sync.
 * See PRD §6.3 / §6.4.
 */

import type {
  JobProduct,
  Product,
  RepairJob,
  RepairStatus,
  PaymentStatus,
} from '../types'
import {
  getJobs,
  getJobSeqMap,
  getProducts,
  makeInternalId,
  setJobs,
  setJobSeqMap,
  setProducts,
} from './storageService.ts'

// ─────────────────────────────────────────────────────────────────────────────
// ID generation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Display job ID: `ARS-{YEAR}-{NNNN}` — sequential within a calendar year,
 * year-rollover safe (sequence resets for a new year; PRD REP-08 / §7.1).
 */
export function nextJobId(year = new Date().getFullYear()): string {
  const jobs = getJobs()
  const seqMap = getJobSeqMap()
  let maxSeq = seqMap[String(year)] ?? 0
  for (const job of jobs) {
    const m = /^ARS-(\d{4})-(\d+)$/.exec(job.job_id)
    if (m && Number(m[1]) === year) {
      maxSeq = Math.max(maxSeq, Number(m[2]))
    }
  }
  return `ARS-${year}-${String(maxSeq + 1).padStart(4, '0')}`
}

// ─────────────────────────────────────────────────────────────────────────────
// Financials
// ─────────────────────────────────────────────────────────────────────────────

/** Grand total = labor + Σ(part.price × part.quantity). */
export function getJobTotal(job: RepairJob): number {
  const parts = job.job_products.reduce(
    (sum, p) => sum + p.price * p.quantity,
    0,
  )
  return (job.repair_charge || 0) + parts
}

/** Balance due = grand total − advance paid. */
export function getJobBalance(job: RepairJob): number {
  return getJobTotal(job) - (job.advance_paid || 0)
}

// ─────────────────────────────────────────────────────────────────────────────
// Stock sync helpers
// Stock is mutated against the products array passed in (so a single write
// happens at the end). Returns the (possibly mutated) products array.
// ─────────────────────────────────────────────────────────────────────────────

function deductParts(products: Product[], jobProducts: JobProduct[]): void {
  for (const jp of jobProducts) {
    const idx = products.findIndex((p) => p.id === jp.product_id)
    if (idx !== -1) {
      products[idx].stock_level -= jp.quantity
    }
    // If the product was deleted from inventory, we silently skip (PRD §6.4 INV-07
    // restore-on-delete explicitly tolerates missing products).
  }
}

function restoreParts(products: Product[], jobProducts: JobProduct[]): void {
  for (const jp of jobProducts) {
    const idx = products.findIndex((p) => p.id === jp.product_id)
    if (idx !== -1) {
      products[idx].stock_level += jp.quantity
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// CRUD
// ─────────────────────────────────────────────────────────────────────────────

export type NewRepairJobInput = Omit<
  RepairJob,
  'id' | 'job_id' | 'created_at' | 'updated_at'
> & {
  /** Optional custom intake date (ISO); defaults to now. PRD REP-14. */
  customCreatedAt?: string
}

/** Create a job: generates ids, applies stock deduction atomically. */
export function createJob(input: NewRepairJobInput): RepairJob {
  const now = input.customCreatedAt ?? new Date().toISOString()
  const year = new Date(now).getFullYear()
  const jobId = nextJobId(year)
  const seqNum = Number(jobId.split('-')[2]) || 1
  const job: RepairJob = {
    id: makeInternalId(),
    job_id: jobId,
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
    // Tag each attached part with the new job id.
    job_products: (input.job_products ?? []).map((jp) => ({
      ...jp,
      id: jp.id || makeInternalId('jp-'),
      job_id: '',
    })),
  }
  job.job_products.forEach((jp) => (jp.job_id = job.id))

  // Stock deduction (atomic single write).
  const products = getProducts()
  deductParts(products, job.job_products)
  setProducts(products)

  const jobs = getJobs()
  jobs.push(job)
  setJobs(jobs)
  const seqMap = getJobSeqMap()
  setJobSeqMap({ ...seqMap, [String(year)]: Math.max(seqMap[String(year)] ?? 0, seqNum) })
  return job
}

/**
 * Update an existing job. Stock is reconciled: restore the OLD parts, then
 * deduct the NEW parts. (PRD REP-20.)
 */
export function updateJob(
  id: string,
  patch: Partial<Omit<RepairJob, 'id' | 'job_id' | 'created_at'>> & {
    customCreatedAt?: string
  },
): RepairJob | null {
  const jobs = getJobs()
  const idx = jobs.findIndex((j) => j.id === id)
  if (idx === -1) return null
  const old = jobs[idx]

  const { customCreatedAt, ...rest } = patch
  let nextPatch = rest

  // Reconcile stock only if parts changed.
  const partsChanging = nextPatch.job_products !== undefined
  if (partsChanging) {
    const products = getProducts()
    restoreParts(products, old.job_products)
    const newParts = (nextPatch.job_products ?? []).map((jp) => ({
      ...jp,
      id: jp.id || makeInternalId('jp-'),
      job_id: old.id,
    }))
    deductParts(products, newParts)
    nextPatch = { ...nextPatch, job_products: newParts }
    setProducts(products)
  }

  const updated: RepairJob = {
    ...old,
    ...nextPatch,
    created_at: customCreatedAt ?? old.created_at,
    updated_at: new Date().toISOString(),
  }
  jobs[idx] = updated
  setJobs(jobs)
  return updated
}

/** Delete a job; restore its parts to stock (PRD REP-20). */
export function deleteJob(id: string): void {
  const jobs = getJobs()
  const target = jobs.find((j) => j.id === id)
  if (!target) return

  const products = getProducts()
  restoreParts(products, target.job_products)
  setProducts(products)

  setJobs(jobs.filter((j) => j.id !== id))
}

/** Get a single job by id. */
export function getJob(id: string): RepairJob | undefined {
  return getJobs().find((j) => j.id === id)
}

// ─────────────────────────────────────────────────────────────────────────────
// Status / payment toggles (PRD §6.3.1)
// ─────────────────────────────────────────────────────────────────────────────

const STATUS_CYCLE: RepairStatus[] = ['Pending', 'Repaired', 'Return']

export function nextStatus(status: RepairStatus): RepairStatus {
  const i = STATUS_CYCLE.indexOf(status)
  return STATUS_CYCLE[(i + 1) % STATUS_CYCLE.length]!
}

export function togglePayment(status: PaymentStatus): PaymentStatus {
  return status === 'Paid' ? 'Unpaid' : 'Paid'
}

/** All jobs sorted newest-first (PRD REP-01). */
export function getAllJobsSorted(): RepairJob[] {
  return [...getJobs()].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )
}
