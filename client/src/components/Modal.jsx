import { useEffect, useRef } from 'react'

export default function Modal({ open, title, onClose, children, footer, size = 'md' }) {
  const overlayRef = useRef()

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose?.() }
    if (open) document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null
  const widths = { sm: '400px', md: '560px', lg: '720px', xl: '900px' }

  return (
    <div className="modal-overlay open" ref={overlayRef} onClick={e => { if (e.target === overlayRef.current) onClose?.() }}>
      <div className="modal" style={{ width: widths[size] || widths.md }}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button type="button" className="modal-close" onClick={onClose}><i className="fa fa-xmark"></i></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  )
}
