/**
 * whatsappService — message templates + wa.me URL generation.
 * See PRD §6.7.
 */

import type { RepairJob } from '../types'
import { getJobBalance, getJobTotal } from './repairService.ts'

/** WhatsApp country code default for the IN market (PRD §3). */
export const ADMIN_WHATSAPP_NUMBER = '917020393676'

/** Format a number as ₹ in en-IN locale (PRD WA-06). */
export function formatINR(amount: number): string {
  return `₹${new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(amount || 0)}`
}

/**
 * Normalize a phone number for wa.me: strip non-digits, prepend 91 if no
 * country code is present (PRD WA-02).
 */
export function normalizePhone(raw: string): string {
  let digits = (raw || '').replace(/\D/g, '')
  // If it already starts with a country code (91...) keep as-is; if it begins
  // with a leading 0 (Indian STD), drop it; if 10 digits and not starting with
  // 91, assume Indian local → prepend 91.
  if (digits.startsWith('91') && digits.length >= 12) return digits
  if (digits.startsWith('0')) digits = digits.slice(1)
  if (digits.length === 10) digits = '91' + digits
  return digits
}

/** Build a wa.me URL with a pre-filled, URL-encoded message. */
export function buildWhatsAppUrl(phone: string, message: string): string {
  const p = normalizePhone(phone)
  return `https://wa.me/${p}?text=${encodeURIComponent(message)}`
}

/** Open a WhatsApp URL in a new tab with noopener/noreferrer (PRD SEC-06). */
export function openWhatsApp(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer')
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared context for templates
// ─────────────────────────────────────────────────────────────────────────────

export interface TemplateContext {
  shopName: string
  shopContact?: string
  ownerName?: string
}

// ─────────────────────────────────────────────────────────────────────────────
// Templates (PRD WA-03 / WA-04 / WA-05)
// ─────────────────────────────────────────────────────────────────────────────

/** Intake — sent when a device is booked in (PRD WA-03). */
export function intakeTemplate(
  ctx: TemplateContext,
  job: RepairJob,
): string {
  return [
    `*${ctx.shopName}*`,
    `Hello ${job.client_name} 👋,`,
    ``,
    `We've received your device for repair. Here are the details:`,
    ``,
    `🔧 *Job ID:* ${job.job_id}`,
    `💻 *Device:* ${job.device_brand} ${job.device_model}`.trim(),
    `📋 *Issue:* ${job.repair_issue}`,
    ``,
    `We'll keep you updated on the progress. Thank you for choosing us!`,
    ctx.shopContact ? `📞 ${ctx.shopContact}` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

/** Completion — sent when a repair is finished (PRD WA-04). */
export function completionTemplate(
  ctx: TemplateContext,
  job: RepairJob,
): string {
  const total = getJobTotal(job)
  const balance = getJobBalance(job)
  return [
    `*${ctx.shopName}*`,
    `Hello ${job.client_name}, congratulations! 🎉`,
    ``,
    `Your device repair is complete:`,
    `💻 *Device:* ${job.device_brand} ${job.device_model}`.trim(),
    `🔧 *Job ID:* ${job.job_id}`,
    ``,
    `💰 *Final Amount:* ${formatINR(total)}`,
    balance > 0
      ? `⚠️ *Balance Due:* ${formatINR(balance)}`
      : `✅ Payment received in full.`,
    ``,
    `You can pick up your device during business hours.`,
    ctx.shopContact ? `📞 ${ctx.shopContact}` : '',
    `Thank you! 🙏`,
  ]
    .filter(Boolean)
    .join('\n')
}

/** Invoice summary — itemized breakdown (PRD WA-05). */
export function invoiceSummaryTemplate(
  ctx: TemplateContext,
  job: RepairJob,
): string {
  const total = getJobTotal(job)
  const balance = getJobBalance(job)
  const lines: string[] = [
    `*${ctx.shopName}*`,
    `Hello ${job.client_name}, here is your repair invoice summary:`,
    ``,
    `🔧 *Job ID:* ${job.job_id}`,
    `💻 *Device:* ${job.device_brand} ${job.device_model}`.trim(),
    ``,
    `*Bill Details:*`,
    `• Labor / Repair Charge: ${formatINR(job.repair_charge)}`,
  ]
  job.job_products.forEach((p) => {
    lines.push(
      `• ${p.name} ×${p.quantity}: ${formatINR(p.price * p.quantity)}`,
    )
  })
  lines.push(``, `*Total:* ${formatINR(total)}`)
  lines.push(`Advance Paid: ${formatINR(job.advance_paid)}`)
  lines.push(`*Balance Due:* ${formatINR(balance)}`)
  lines.push(`Payment Status: *${job.payment_status}*`)
  lines.push(``, `Thank you for your business! 🙏`)
  if (ctx.shopContact) lines.push(`📞 ${ctx.shopContact}`)
  return lines.join('\n')
}

export type TemplateKind = 'intake' | 'completion' | 'invoice'

export const TEMPLATE_LABELS: Record<TemplateKind, string> = {
  intake: 'Job Intake',
  completion: 'Repair Complete',
  invoice: 'Invoice Summary',
}

/** Build the message for a given template kind. */
export function buildMessage(
  kind: TemplateKind,
  ctx: TemplateContext,
  job: RepairJob,
): string {
  switch (kind) {
    case 'intake':
      return intakeTemplate(ctx, job)
    case 'completion':
      return completionTemplate(ctx, job)
    case 'invoice':
      return invoiceSummaryTemplate(ctx, job)
  }
}

/** Convenience: build message + URL for a job in one call. */
export function buildJobWhatsApp(
  kind: TemplateKind,
  ctx: TemplateContext,
  job: RepairJob,
): string {
  return buildWhatsAppUrl(job.mobile_number, buildMessage(kind, ctx, job))
}

// ─────────────────────────────────────────────────────────────────────────────
// "Buy via WhatsApp" — license purchase flow (PRD WA-09)
// ─────────────────────────────────────────────────────────────────────────────

export function buildPurchaseMessage(
  ctx: TemplateContext,
  installationId: string,
  planLabel: string,
  planPrice: number,
): string {
  return [
    `*License Purchase Request*`,
    ``,
    `I'd like to buy the ARS Computer Repair Service license.`,
    ``,
    `*Plan:* ${planLabel} (${formatINR(planPrice)})`,
    `*Shop:* ${ctx.shopName}`,
    ctx.ownerName ? `*Owner:* ${ctx.ownerName}` : '',
    ctx.shopContact ? `*Contact:* ${ctx.shopContact}` : '',
    `*Installation ID:* ${installationId}`,
  ]
    .filter(Boolean)
    .join('\n')
}

export function buildPurchaseUrl(
  ctx: TemplateContext,
  installationId: string,
  planLabel: string,
  planPrice: number,
): string {
  return buildWhatsAppUrl(
    ADMIN_WHATSAPP_NUMBER,
    buildPurchaseMessage(ctx, installationId, planLabel, planPrice),
  )
}
