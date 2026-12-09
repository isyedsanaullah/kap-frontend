import { Pdf01Icon, WhatsappIcon } from '@hugeicons/core-free-icons';
import { Button, CenteredModal, Field, Label } from '../../../components/ui';
import { HugeIcon } from '../../../components/icons/HugeIcon';

/**
 * Pure JSX modal for editing and sharing a customer PDF report on WhatsApp.
 */
export default function WhatsAppMessageModal({
  open,
  phone,
  message,
  onChangeMessage,
  sharing,
  onClose,
  onSend,
}) {
  return (
    <CenteredModal
      open={open}
      onClose={sharing ? undefined : onClose}
      title="Share Report on WhatsApp"
      subtitle={phone}
      icon={WhatsappIcon}
      maxWidth="max-w-md"
      footer={
        <>
          <Button variant="stroke" onClick={onClose} disabled={sharing}>
            Cancel
          </Button>
          <Button variant="success" icon={WhatsappIcon} loading={sharing} onClick={onSend}>
            {sharing ? 'Preparing & Sharing...' : 'Share PDF on WhatsApp'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#289A48]/10 border border-[#289A48]/25">
          <div className="flex items-center justify-center size-9 rounded-xl bg-[#289A48] text-white shrink-0">
            <HugeIcon icon={Pdf01Icon} size={18} tone="inherit" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-caption font-semibold text-t-primary">PDF Report Statement</p>
            <p className="text-caption text-t-secondary truncate">
              Attached with company header & logo
            </p>
          </div>
          <Label variant="green">PDF</Label>
        </div>

        <Field
          textarea
          rows={5}
          label="Message (Filter details only)"
          value={message}
          onChange={(e) => onChangeMessage(e.target.value)}
          disabled={sharing}
        />

        <p className="text-caption text-t-tertiary">
          On supported devices, the PDF file attaches directly into WhatsApp. On desktop browsers, the PDF downloads automatically to attach in chat.
        </p>
      </div>
    </CenteredModal>
  );
}
