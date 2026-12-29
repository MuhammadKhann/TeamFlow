import { useEffect, useRef, useSyncExternalStore, type FormEvent } from 'react'
import { closeDialog, getDialog, subscribeDialog, type Values } from './dialog'

export default function DialogHost() {
  const request = useSyncExternalStore(subscribeDialog, getDialog)
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (request && !ref.current?.open) ref.current?.showModal()
  }, [request])

  if (!request) return null

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const values: Values = {}
    for (const field of request!.fields) values[field.name] = String(data.get(field.name) ?? '')
    closeDialog(values)
  }

  return (
    <dialog ref={ref} className="app-dialog" onCancel={event => { event.preventDefault(); closeDialog(null) }}>
      <form onSubmit={submit}>
        <h2>{request.title}</h2>
        {request.fields.map(field => {
          const props = { name: field.name, defaultValue: field.value, required: field.required }
          return (
            <label key={field.name}>
              {field.label}
              {field.type === 'textarea' ? <textarea rows={3} {...props} />
                : field.type === 'select' ? (
                  <select {...props}>
                    {field.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                ) : <input type={field.type || 'text'} inputMode={field.type === 'number' ? 'numeric' : undefined} {...props} />}
            </label>
          )
        })}
        <div className="dialog-actions">
          <button type="button" onClick={() => closeDialog(null)}>Cancel</button>
          <button type="submit" className={request.danger ? 'danger' : 'primary'}>{request.submitLabel}</button>
        </div>
      </form>
    </dialog>
  )
}
