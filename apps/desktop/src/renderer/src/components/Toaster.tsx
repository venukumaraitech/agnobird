import { cn } from '@/lib/cn'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from '@/lib/ui-icons'
import { type ToastTone, useToasts } from '@/store/toasts'

const ICON: Record<Exclude<ToastTone, 'quiet'>, { Icon: typeof Info; color: string }> = {
  info: { Icon: Info, color: 'text-info' },
  success: { Icon: CheckCircle2, color: 'text-success' },
  warning: { Icon: AlertTriangle, color: 'text-warning' },
  error: { Icon: XCircle, color: 'text-danger' },
}

export function Toaster() {
  const { toasts, dismiss } = useToasts()
  return (
    <div className="pointer-events-none fixed bottom-10 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((t) =>
        t.tone === 'quiet' ? (
          <div
            key={t.id}
            className="animate-pop rounded-full bg-overlay px-3 py-1 text-xs text-fg-muted shadow-[var(--shadow-popover)]"
          >
            {t.title}
          </div>
        ) : (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto flex w-[380px] animate-pop items-start gap-3 rounded-[12px] bg-overlay p-3 shadow-[var(--shadow-popover)]"
          >
            {(() => {
              const { Icon, color } = ICON[t.tone]
              return <Icon size={16} className={cn('mt-px shrink-0', color)} />
            })()}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-fg">{t.title}</div>
              {t.detail && (
                <div className="mt-0.5 break-words text-xs text-fg-muted">{t.detail}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="text-fg-faint hover:text-fg"
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        ),
      )}
    </div>
  )
}
