/**
 * InvoicePrintTemplate — print-optimized, professional invoice layout. PRD §6.6.
 *
 * Renders on a fixed white background so it prints cleanly regardless of the
 * active theme. Visual design adapted from the modern purple-accent invoice
 * (two-column billing grid, bordered rotated "PAID" stamp, styled totals).
 * Pair with the `.invoice*` and `@media print` rules in index.css.
 */

import type { RepairJob, ShopSettings } from '../types'
import { getJobBalance, getJobTotal } from '../services/repairService'
import { formatINR } from '../services/whatsappService'

interface InvoicePrintTemplateProps {
  job: RepairJob
  settings: ShopSettings
}

export default function InvoicePrintTemplate({
  job,
  settings,
}: InvoicePrintTemplateProps) {
  const total = getJobTotal(job)
  const balance = getJobBalance(job)
  const paid = job.payment_status === 'Paid'
  const shopName = settings.shop_name || 'Computer Repair Shop'

  const issued = new Date(job.created_at).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  return (
    <div className="invoice">
      {paid && <div className="invoice__paid-badge">Paid</div>}
      <div className="invoice__content">
        {/* ── Header ──────────────────────────────────────────────── */}
        <header className="invoice__header">
          <div>
            <div className="invoice__logo">{shopName}</div>
            <div className="invoice__company">
              {settings.shop_address && <>{settings.shop_address}<br /></>}
              {settings.shop_contact && <>Contact: {settings.shop_contact}<br /></>}
              {settings.shop_email && <>Email: {settings.shop_email}</>}
            </div>
          </div>
          <div className="invoice__meta">
            <h1 className="invoice__title">INVOICE</h1>
            <div className="invoice__meta-details">
              Invoice No: <span>{job.job_id}</span><br />
              Date: <span>{issued}</span><br />
              Status:{' '}
              <span className={paid ? 'text-brand-green-dark font-bold' : 'text-accent-pink font-bold'}>
                {job.payment_status.toUpperCase()}
              </span>
            </div>
          </div>
        </header>

        {/* ── Billing grid ────────────────────────────────────────── */}
        <section className="invoice__billing">
          <div className="invoice__billing-box">
            <h3 className="invoice__billing-title">Billed To</h3>
            <div className="invoice__client-name">{job.client_name}</div>
            <div className="invoice__client-address">
              {job.mobile_number}
              {job.address && <><br />{job.address}</>}
            </div>
          </div>
          <div className="invoice__billing-box">
            <h3 className="invoice__billing-title">Device Details</h3>
            <div className="invoice__client-address">
              <strong>{job.device_type}</strong> &middot; {job.device_brand}{' '}
              {job.device_model}
              {job.serial_number && <><br />Serial: {job.serial_number}</>}
              <br />
              <span className="invoice__issue-label">Issue:</span>{' '}
              {job.repair_issue}
            </div>
          </div>
        </section>

        {/* ── Line items ──────────────────────────────────────────── */}
        <table className="invoice__table">
          <thead>
            <tr>
              <th className="invoice__col-desc">Description</th>
              <th className="invoice__col-qty">Qty</th>
              <th className="invoice__col-price">Unit Price</th>
              <th className="invoice__col-amt">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="invoice__item-desc">
                Labor / Repair Charge
                <span className="invoice__item-sub">
                  Service &amp; diagnostics
                </span>
              </td>
              <td className="invoice__col-qty">1</td>
              <td className="invoice__col-price">{formatINR(job.repair_charge)}</td>
              <td className="invoice__col-amt">{formatINR(job.repair_charge)}</td>
            </tr>
            {job.job_products.map((p) => (
              <tr key={p.id}>
                <td className="invoice__item-desc">
                  {p.name}
                  <span className="invoice__item-sub">Part / accessory</span>
                </td>
                <td className="invoice__col-qty">{p.quantity}</td>
                <td className="invoice__col-price">{formatINR(p.price)}</td>
                <td className="invoice__col-amt">
                  {formatINR(p.price * p.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* ── Totals ──────────────────────────────────────────────── */}
        <div className="invoice__totals">
          <table className="invoice__totals-table">
            <tbody>
              <tr>
                <td>Subtotal</td>
                <td className="invoice__totals-amt">{formatINR(total)}</td>
              </tr>
              <tr>
                <td>Advance Paid</td>
                <td className="invoice__totals-amt">
                  &minus; {formatINR(job.advance_paid)}
                </td>
              </tr>
              <tr>
                <td className="invoice__grand-label">Balance Due</td>
                <td className="invoice__grand-amt">{formatINR(balance)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* ── Footer ──────────────────────────────────────────────── */}
        <footer className="invoice__foot">
          Thank you for choosing {shopName}. We appreciate your business!
          <br />
          Goods once sold are not returnable. This is a computer-generated
          invoice and does not require a physical signature.
        </footer>
      </div>
    </div>
  )
}
