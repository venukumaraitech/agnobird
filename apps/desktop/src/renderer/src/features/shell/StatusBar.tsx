import { AlertCircle, AlertTriangle, CheckCircle2 } from '@/lib/ui-icons'
import { useDoc, useIsDirty } from '@/store/document'

export function StatusBar() {
  const diagnostics = useDoc((s) => s.diagnostics)
  const catalog = useDoc((s) => s.catalog)
  const count = useDoc((s) => Object.keys(s.doc.flow.components).length)
  const project = useDoc((s) => s.project)
  const select = useDoc((s) => s.select)
  const dirty = useIsDirty()
  const errors = diagnostics.filter((d) => d.severity === 'error').length
  const warnings = diagnostics.filter((d) => d.severity === 'warning').length

  return (
    <footer className="flex h-[26px] shrink-0 items-center gap-3 border-t border-line bg-surface px-3 text-[11px] text-fg-subtle">
      <button
        type="button"
        onClick={() => select([])}
        className="flex items-center gap-2.5 hover:text-fg"
        title="Show problems"
      >
        {errors + warnings === 0 ? (
          <span className="flex items-center gap-1">
            <CheckCircle2 size={12} className="text-success" /> No problems
          </span>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <AlertCircle size={12} className={errors ? 'text-danger' : ''} /> {errors}
            </span>
            <span className="flex items-center gap-1">
              <AlertTriangle size={12} className={warnings ? 'text-warning' : ''} /> {warnings}
            </span>
          </>
        )}
      </button>
      <span className="text-fg-faint">·</span>
      <span>
        {count} component{count === 1 ? '' : 's'}
      </span>
      <span className="flex-1" />
      {project && <span>{dirty ? 'Unsaved changes' : 'Saved'}</span>}
      {catalog && (
        <span className="rounded-[4px] bg-ink/[0.05] px-1.5 py-px font-mono text-[10.5px] text-fg-muted">
          agno {catalog.agnoVersion}
        </span>
      )}
    </footer>
  )
}
