// In-app replacement for window.prompt / window.confirm.
export type Field = {
  name: string
  label: string
  type?: 'text' | 'textarea' | 'select' | 'number' | 'date' | 'datetime-local'
  value?: string
  required?: boolean
  options?: { value: string; label: string }[]
}

export type Values = Record<string, string>

export type DialogRequest = {
  title: string
  fields: Field[]
  submitLabel: string
  danger: boolean
  resolve: (values: Values | null) => void
}

let current: DialogRequest | null = null
const listeners = new Set<() => void>()

export const getDialog = () => current

export function subscribeDialog(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function settle(values: Values | null) {
  const request = current
  current = null
  listeners.forEach(listener => listener())
  request?.resolve(values)
}

// Called by the dialog buttons: also removes the history entry added on open.
export function closeDialog(values: Values | null) {
  if (!current) return
  settle(values)
  window.history.back()
}

// Called when the user presses back: the history entry is already gone.
export function cancelDialog() {
  if (current) settle(null)
}

function open(request: Omit<DialogRequest, 'resolve'>) {
  return new Promise<Values | null>(resolve => {
    if (current) { resolve(null); return }
    window.history.pushState(window.history.state, '')
    current = { ...request, resolve }
    listeners.forEach(listener => listener())
  })
}

export function askForm(title: string, fields: Field[], submitLabel = 'Save') {
  return open({ title, fields, submitLabel, danger: false })
}

export async function askConfirm(message: string) {
  return (await open({ title: message, fields: [], submitLabel: 'Confirm', danger: true })) !== null
}
