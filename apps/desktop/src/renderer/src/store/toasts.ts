import { create } from 'zustand'

export type ToastTone = 'quiet' | 'info' | 'success' | 'warning' | 'error'

export interface Toast {
  id: number
  tone: ToastTone
  title: string
  detail?: string
}

interface ToastStore {
  toasts: Toast[]
  push(t: Omit<Toast, 'id'>): void
  dismiss(id: number): void
}

let next = 1
const DURATION: Record<ToastTone, number> = {
  quiet: 1400,
  info: 4000,
  success: 3000,
  warning: 6000,
  error: 8000,
}

export const useToasts = create<ToastStore>((set, get) => ({
  toasts: [],
  push(t) {
    const id = next++
    // Quiet toasts replace each other instead of stacking (undo spam, repeated saves).
    const kept = t.tone === 'quiet' ? get().toasts.filter((x) => x.tone !== 'quiet') : get().toasts
    set({ toasts: [...kept, { ...t, id }].slice(-4) })
    setTimeout(() => get().dismiss(id), DURATION[t.tone])
  },
  dismiss(id) {
    set({ toasts: get().toasts.filter((t) => t.id !== id) })
  },
}))

const push = (tone: ToastTone) => (title: string, detail?: string) =>
  useToasts.getState().push(detail === undefined ? { tone, title } : { tone, title, detail })

export const toast = {
  quiet: push('quiet'),
  info: push('info'),
  success: push('success'),
  warning: push('warning'),
  error: push('error'),
}
