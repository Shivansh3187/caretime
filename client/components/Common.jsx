import { useEffect, useRef } from 'react'
import { LoaderCircle, X } from 'lucide-react'

export function Status({ resource }) {
  if (resource.loading) return <div className="state" role="status">
    <LoaderCircle className="animate-spin" /> Loading…
  </div>
  if (resource.error) return <div className="state" role="alert">
    {resource.error} <button className="link" onClick={resource.reload}>Try again</button>
  </div>
  return null
}

export function Modal({ title, close, busy = false, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); if (!busy) close() }}>
    <div className="flex items-center justify-between gap-3 mb-5">
      <h2>{title}</h2>
      <button type="button" className="icon" aria-label="Close" disabled={busy} onClick={close}><X /></button>
    </div>
    {children}
  </dialog>
}

export function Portrait({ doctor }) {
  const x = (doctor.portrait % 3) * 50
  const y = Math.floor(doctor.portrait / 3) * 100
  return <div className="portrait" style={{ backgroundPosition: x + '% ' + y + '%' }} />
}
