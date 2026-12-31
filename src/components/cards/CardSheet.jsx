'use client'

import { useEffect, useRef } from 'react'

export default function CardSheet({ title, onClose, children }) {
  const element = useRef(null)
  const returnFocus = useRef(null)
  useEffect(() => {
    const dialog = element.current
    returnFocus.current = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      returnFocus.current?.focus()
    }
  }, [])
  return (
    <dialog ref={element} aria-label={title} onClose={onClose} className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border border-line bg-ink p-4 text-chalk backdrop:bg-black/60">
      <div className="mx-auto max-w-lg space-y-3">
        <form method="dialog" className="text-right"><button autoFocus type="submit" className="min-h-10 px-3 text-volt underline">Close</button></form>
        {children}
      </div>
    </dialog>
  )
}
