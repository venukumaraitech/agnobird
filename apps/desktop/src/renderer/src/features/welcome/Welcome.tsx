/**
 * First screen: start from a template, open a folder, or jump back into a recent project.
 */
import type { RecentProject } from '@shared/host'
import { ArrowRight, FolderOpen, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { LogoMark } from '@/components/Logo'
import { Kbd } from '@/components/ui/kbd'
import { host } from '@/host'
import { KindTile } from '@/lib/kinds'
import { useDoc } from '@/store/document'
import { TEMPLATES } from '../templates/templates'
import { newProject, openProject } from './actions'

function timeAgo(ms: number): string {
  const s = Math.max(0, (Date.now() - ms) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

function shortPath(path: string): string {
  return path.replace(/^\/(Users|home)\/[^/]+/, '~')
}

export function Welcome() {
  const catalog = useDoc((s) => s.catalog)
  const catalogError = useDoc((s) => s.catalogError)
  const [recent, setRecent] = useState<RecentProject[]>([])

  useEffect(() => {
    host.recentProjects().then(setRecent, () => setRecent([]))
  }, [])

  return (
    <div className="relative flex h-full overflow-y-auto">
      <div className="welcome-glow pointer-events-none absolute inset-x-0 top-0 h-[420px]" />
      <div className="relative mx-auto flex w-full max-w-[880px] flex-col px-10 pt-[9vh] pb-16">
        <div className="flex items-center gap-3">
          <LogoMark size={36} />
          <div>
            <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-fg">Shepherd</h1>
            <p className="text-sm text-fg-muted">
              The visual IDE for Agno. Design agents, teams and workflows, get real Python.
            </p>
          </div>
        </div>

        <div className="mt-8 flex gap-2">
          <button type="button" className="welcome-action" onClick={() => newProject('blank')}>
            <Plus size={15} className="text-brand" />
            New project
            <Kbd shortcut="mod+n" className="ml-auto" />
          </button>
          <button type="button" className="welcome-action" onClick={() => void openProject()}>
            <FolderOpen size={15} className="text-fg-muted" />
            Open folder…
            <Kbd shortcut="mod+o" className="ml-auto" />
          </button>
        </div>

        <section className="mt-10">
          <h2 className="mb-3 text-xs font-medium uppercase tracking-[0.06em] text-fg-subtle">
            Start from a template
          </h2>
          {catalogError && (
            <p className="text-sm text-danger">Component catalog failed to load: {catalogError}</p>
          )}
          <div className="grid grid-cols-2 gap-3">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                disabled={!catalog}
                onClick={() => newProject(t.id)}
                className="group relative flex min-h-[118px] flex-col items-start rounded-[12px] bg-surface p-4 text-left shadow-[inset_0_0_0_1px_var(--color-line)] transition-[box-shadow,background-color] duration-150 hover:bg-raised hover:shadow-[inset_0_0_0_1px_var(--color-line-strong)] disabled:opacity-50"
              >
                <div className="flex gap-1.5">
                  {t.kinds.length === 0 ? (
                    <span className="flex size-7 items-center justify-center rounded-[8px] border border-dashed border-line-strong text-fg-subtle">
                      <Plus size={14} />
                    </span>
                  ) : (
                    t.kinds.map((k) => <KindTile key={k} kind={k} size={28} />)
                  )}
                </div>
                <div className="mt-3.5 text-sm font-medium text-fg">{t.title}</div>
                <div className="mt-0.5 text-xs leading-[1.45] text-fg-muted">{t.description}</div>
                <ArrowRight
                  size={14}
                  className="absolute top-4 right-4 -translate-x-1 text-fg-subtle opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100"
                />
              </button>
            ))}
          </div>
        </section>

        {recent.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-2 text-xs font-medium uppercase tracking-[0.06em] text-fg-subtle">
              Recent
            </h2>
            <ul className="-mx-2">
              {recent.slice(0, 8).map((r) => (
                <li key={r.path}>
                  <button
                    type="button"
                    onClick={() => void openProject(r.path)}
                    className="flex h-9 w-full items-center gap-3 rounded-[8px] px-2 text-left text-sm hover:bg-hover"
                  >
                    <span className="text-fg">{r.name}</span>
                    <span className="truncate font-mono text-[11px] text-fg-subtle">
                      {shortPath(r.path)}
                    </span>
                    <span className="ml-auto shrink-0 text-xs text-fg-faint">
                      {timeAgo(r.openedAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
