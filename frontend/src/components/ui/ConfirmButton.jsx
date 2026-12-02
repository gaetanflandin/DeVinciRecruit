import PropTypes from 'prop-types'
import { useId, useRef } from 'react'
import Button from './Button'

/**
 * Bouton qui ouvre une boîte de confirmation (<dialog> natif : focus piégé
 * et touche Échap gérés par le navigateur) avant de lancer une action risquée.
 */
export default function ConfirmButton({ title, description, confirmLabel = 'Confirmer', onConfirm, loading, children, ...buttonProps }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  const close = () => dialogRef.current?.close()

  async function handleConfirm() {
    await onConfirm()
    close()
  }

  return (
    <>
      <Button {...buttonProps} onClick={() => dialogRef.current?.showModal()}>
        {children}
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-2xl border border-line bg-surface p-6 text-ink shadow-xl backdrop:bg-ink/40"
      >
        <h2 id={titleId} className="text-xl font-semibold">
          {title}
        </h2>
        {description && <p className="mt-2 text-sm text-muted">{description}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={close}>
            Annuler
          </Button>
          <Button variant="primary" loading={loading} onClick={handleConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </dialog>
    </>
  )
}

ConfirmButton.propTypes = {
  title: PropTypes.string.isRequired,
  description: PropTypes.node,
  confirmLabel: PropTypes.string,
  onConfirm: PropTypes.func.isRequired,
  loading: PropTypes.bool,
  children: PropTypes.node.isRequired,
}
