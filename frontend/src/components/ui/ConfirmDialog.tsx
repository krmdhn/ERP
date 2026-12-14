import { Button } from './Button'
import { Modal } from './Modal'

export interface ConfirmDialogProps {
  open: boolean
  /** Called when the user confirms the action. */
  onConfirm: () => void
  /** Called when the user cancels (or the dialog is dismissed). */
  onCancel: () => void
  /** Dialog title; defaults to "Konfirmasi". */
  title?: string
  /** Explanation of the consequence of the action. */
  message: string
  /** Confirm button label; defaults to "Ya, Lanjutkan". */
  confirmLabel?: string
  /** Cancel button label; defaults to "Batal". */
  cancelLabel?: string
  /** Destructive actions use a red confirm button (default true). */
  destructive?: boolean
  /** Disables the confirm button, e.g. while the mutation runs. */
  loading?: boolean
}

/**
 * Confirmation dialog for destructive actions (PRD section 8.4).
 * Uses the accessible Modal and adds explicit confirm/cancel actions.
 */
export function ConfirmDialog({
  open,
  onConfirm,
  onCancel,
  title = 'Konfirmasi',
  message,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  destructive = true,
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'destructive' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm text-neutral-600">{message}</p>
    </Modal>
  )
}
