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
import { Button } from './ui/Button'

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
          <div className="flex gap-sm mb-md flex-wrap">
            {ORDER.map((kind) => (
              <Button
                key={kind}
                type="button"
                variant={selected === kind ? 'primary' : 'ghost'}
                onClick={() => setSelected(kind)}
              >
                {TEMPLATE_LABELS[kind]}
              </Button>
            ))}
          </div>
          <div className="section-title">Message preview</div>
          <pre
            className="text-sm"
            style={{
              whiteSpace: 'pre-wrap',
              background: 'var(--color-surface-soft)',
              border: '1px solid var(--color-hairline)',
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
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="success" onClick={send}>
            <Send size={15} className="mr-sm inline" /> Send via WhatsApp
          </Button>
        </div>
      </div>
    </div>
  )
}
