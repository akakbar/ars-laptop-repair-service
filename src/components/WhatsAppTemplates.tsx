/**
 * WhatsAppTemplates — modal to pick a message template for a specific job and
 * send it via WhatsApp. PRD WA-07 / CLI-06.
 */

import { useState } from 'react'
import { Send } from 'lucide-react'
import WhatsAppIcon from './icons/WhatsAppIcon'
import type { RepairJob } from '../types'
import {
  TEMPLATE_LABELS,
  buildMessage,
  buildWhatsAppUrl,
  openWhatsApp,
  type TemplateKind,
  type TemplateContext,
} from '../services/whatsappService'

interface WhatsAppTemplatesProps {
  job: RepairJob
  ctx: TemplateContext
  onClose: () => void
}

const ORDER: TemplateKind[] = ['intake', 'completion', 'invoice']

export default function WhatsAppTemplates({
  job,
  ctx,
  onClose,
}: WhatsAppTemplatesProps) {
  const [selected, setSelected] = useState<TemplateKind>('intake')
  const message = buildMessage(selected, ctx, job)

  const send = () => {
    openWhatsApp(buildWhatsAppUrl(job.mobile_number, message))
    onClose()
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal modal--lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal__head">
          <h3>
            <WhatsAppIcon
              size={18}
              style={{ verticalAlign: '-3px', marginRight: 6 }}
            />
            WhatsApp — {job.client_name}
          </h3>
        </div>
        <div className="modal__body">
          <div className="section-title">Choose a template</div>
          <div className="flex gap-2 mb-4 flex-wrap">
            {ORDER.map((kind) => (
              <button
                key={kind}
                type="button"
                className={`btn btn--sm ${selected === kind ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => setSelected(kind)}
              >
                {TEMPLATE_LABELS[kind]}
              </button>
            ))}
          </div>
          <div className="section-title">Message preview</div>
          <pre
            className="text-sm"
            style={{
              whiteSpace: 'pre-wrap',
              background: 'var(--color-surface-2)',
              border: '1px solid var(--color-border)',
              borderRadius: 10,
              padding: 14,
              fontFamily: 'inherit',
              maxHeight: 260,
              overflowY: 'auto',
            }}
          >
            {message}
          </pre>
        </div>
        <div className="modal__foot">
          <button className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn--success" onClick={send}>
            <Send size={15} /> Send via WhatsApp
          </button>
        </div>
      </div>
    </div>
  )
}
